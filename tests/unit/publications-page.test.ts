// The publications page (D112, redesign brief 07): every entry as facts.md §6 gives it (year,
// venue, authors, title, DOI), no TL;DR that facts.md still marks DRAFT, BibTeX and the copied
// citation built from the entry's own fields only, the filters' words from facts.md, and a
// working paper's status exactly as its build page has it, with no venue, no submission status
// and never "open source".
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'astro/zod';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { buildSchema, publicationSchema, themeSchema } from '../../src/content/schemas.ts';
import {
  PUB_FACET_LABELS,
  PUB_FILTER_ROLES,
  PUB_FILTER_THEMES,
  PUB_FILTER_TYPES,
  WORKING_PAPERS,
} from '../../src/data/publications-page.ts';
import { FLAGS } from '../../src/data/site.ts';
import { joinAuthors } from '../../src/lib/format.ts';
import {
  bibtex,
  bibtexFields,
  bibtexKey,
  citationText,
  detailParts,
  doiOf,
  facetsOf,
  themesOf,
} from '../../src/lib/publications.ts';
import { approvedTldr, isListedPublication } from '../../src/lib/visibility.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');
const CONTENT = join(ROOT, 'src', 'content');

/** Spaces collapsed, emphasis marks out, quotes straight: how facts.md and the site compare. */
const flat = (text: string) =>
  text.replace(/[*`]/g, '').replace(/\s+/g, ' ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').trim();

const FACTS = read('content', 'facts.md');
const section = (start: string, end: string) =>
  FACTS.slice(FACTS.indexOf(start), FACTS.indexOf(end, FACTS.indexOf(start) + 1));
const SECTION_6 = section('\n## 6. ', '\n## 7. ');
const SECTION_5 = section('\n## 5. ', '\n## 6. ');

/** Entry "N. ..." of facts.md §6, on one line, up to the next entry or blank line. */
function factsEntry(number: number): string {
  const match = new RegExp(`\\n {0,3}${number}\\. [^]*?(?=\\n {0,3}\\d+\\. |\\n\\n)`).exec(
    SECTION_6.slice(SECTION_6.indexOf('Refereed conference papers')),
  );
  return flat(match?.[0] ?? '');
}

/** facts.md §6's TL;DR lines (D28), by item number: "DRAFT: text", "TODO(jimmy): ...", or text. */
const TLDR_LINES = new Map<number, string>(
  [
    ...flat(
      SECTION_6.slice(
        SECTION_6.indexOf('TL;DR lines for first-author papers'),
        SECTION_6.indexOf('In preparation'),
      ),
    ).matchAll(/- \[(\d+)\] (.*?)(?= - \[\d+\] |$)/g),
  ].map(([, number, text]) => [Number(number), text!.trim()]),
);

function frontMatter(path: string): unknown {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(path, 'utf8'));
  if (!match) throw new Error(`No front matter in ${path}`);
  return parseYaml(match[1]!);
}

const PUBLICATIONS = z
  .array(publicationSchema)
  .parse(parseYaml(read('src', 'content', 'publications.yaml')));
const LISTED = PUBLICATIONS.filter(isListedPublication);
const THEMES = readdirSync(join(CONTENT, 'themes'))
  .filter((name) => /\.mdx?$/.test(name))
  .map((name) => ({
    id: name.replace(/\.mdx?$/, ''),
    data: themeSchema.parse(frontMatter(join(CONTENT, 'themes', name))),
  }));
const BUILDS = readdirSync(join(CONTENT, 'builds'))
  .filter((name) => /\.mdx?$/.test(name))
  .map((name) => ({
    id: name.replace(/\.mdx?$/, ''),
    data: buildSchema(() => z.string()).parse(frontMatter(join(CONTENT, 'builds', name))),
  }));

describe('the entries match facts.md §6 (D112)', () => {
  it('lists the 12 peer-reviewed items', () => {
    expect(LISTED.map((pub) => pub.factsNumber).sort((a, b) => a! - b!)).toEqual(
      Array.from({ length: 12 }, (_, i) => i + 1),
    );
  });

  for (const pub of LISTED) {
    it(`[${pub.factsNumber}] ${pub.id}: year, venue, authors, title and DOI as facts.md has them`, () => {
      const entry = factsEntry(pub.factsNumber!);
      expect(entry, 'its facts.md entry').not.toBe('');
      // Authors in facts.md's order, as one list: "A, B, & C (year)".
      expect(entry).toContain(`${joinAuthors(pub.authors)} (${pub.year}).`);
      expect(entry).toContain(flat(pub.title));
      expect(entry).toContain(flat(pub.venue));
      if (pub.details)
        for (const part of pub.details.split(/,\s*/)) expect(entry, part).toContain(part);
      // A DOI on the site exactly when facts.md gives one, and the same one.
      const factsDoi = /\bDOI (10\.\d{4,9}\/\S+?)[.)]?(?: |$)/.exec(entry)?.[1];
      expect(doiOf(pub), 'DOI').toBe(factsDoi);
      if (!factsDoi) expect(pub.url, 'no other link in place of a DOI').toBeUndefined();
      // First authorship is facts.md's "*" (which flat() takes out, so read the raw list).
      expect(pub.firstAuthor).toBe(
        new RegExp(`\\n {0,4}${pub.factsNumber}\\. \\*`).test(SECTION_6),
      );
    });
  }
});

describe('one-line takeaways (D28)', () => {
  it('reads a TL;DR line, or its TODO, for every first-author paper in facts.md', () => {
    for (const pub of LISTED.filter((item) => item.firstAuthor))
      expect(TLDR_LINES.has(pub.factsNumber!), `[${pub.factsNumber}]`).toBe(true);
  });

  it('shows none that facts.md still marks DRAFT, and an approved one word for word', () => {
    for (const pub of LISTED) {
      const line = TLDR_LINES.get(pub.factsNumber!);
      const shown = approvedTldr(pub);
      if (!line || /DRAFT|TODO/.test(line)) {
        expect(shown, `[${pub.factsNumber}] ${line ?? 'no line'}`).toBeNull();
      } else {
        expect(shown, `[${pub.factsNumber}]`).toBe(line);
      }
      // Whatever the yaml says, a DRAFT text never comes out of approvedTldr.
      if (pub.tldr && line?.startsWith('DRAFT'))
        expect(approvedTldr({ ...pub, tldr: { ...pub.tldr, draft: true } })).toBeNull();
    }
  });

  it('keeps each drafted text the same as its DRAFT line, so approving one changes no words', () => {
    for (const pub of LISTED.filter((item) => item.tldr)) {
      const line = TLDR_LINES.get(pub.factsNumber!) ?? '';
      expect(line.replace(/^DRAFT: /, ''), `[${pub.factsNumber}]`).toBe(flat(pub.tldr!.text));
    }
  });

  it('shows the three takeaways of the published 2026 papers, one number at most (Dec 15, 2026)', () => {
    const shown = LISTED.filter((pub) => approvedTldr(pub));
    expect(shown.map((pub) => pub.factsNumber).sort((a, b) => a! - b!)).toEqual([1, 2, 10]);
    for (const pub of shown) {
      expect(pub.year, pub.id).toBe(2026);
      // A rounded figure in a takeaway, never a decimal; at most one per line.
      const numbers = approvedTldr(pub)!.match(/\d+(?:[.,]\d+)?%?/g) ?? [];
      expect(numbers.length, pub.id).toBeLessThanOrEqual(1);
      for (const number of numbers) expect(number, pub.id).not.toMatch(/[.,]/);
    }
  });
});

describe('BibTeX and the copied citation come from the entry alone (D112)', () => {
  it('reads every part of every entry’s details, and gives each paper its own key', () => {
    for (const pub of LISTED) expect(detailParts(pub.details).unread, pub.id).toEqual([]);
    // The two 2026 full papers as Jimmy cited them (Dec 15, 2026): full names, pages, publisher.
    const icalt = LISTED.find((pub) => pub.id === 'icalt-2026-interest-extraction')!;
    expect(icalt.venue).toBe(
      '2026 IEEE International Conference on Advanced Learning Technologies (ICALT)',
    );
    expect(Object.fromEntries(bibtexFields(icalt))).toMatchObject({
      publisher: 'IEEE',
      pages: '59--63',
    });
    const icids = LISTED.find((pub) => pub.id === 'icids-2026-hands-as-narrators')!;
    expect(icids.venue).toBe(
      '19th International Conference on Interactive Digital Storytelling (ICIDS 2026)',
    );
    expect(Object.fromEntries(bibtexFields(icids))).toMatchObject({
      publisher: 'Springer',
      pages: '144--163',
    });
    const keys = LISTED.map(bibtexKey);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) expect(key).toMatch(/^[a-z]+\d{4}[a-z]+$/);
  });

  for (const pub of LISTED) {
    it(`${pub.id}: every field is one of its own`, () => {
      const fields = Object.fromEntries(bibtexFields(pub));
      const allowed = ['author', 'title', 'booktitle', 'year', 'publisher', 'series', 'volume'];
      for (const name of Object.keys(fields)) expect([...allowed, 'pages', 'doi']).toContain(name);
      expect(fields.author).toBe(pub.authors.join(' and '));
      expect(fields.title).toBe(`{${pub.title}}`);
      expect(fields.booktitle).toBe(pub.venue);
      expect(fields.year).toBe(String(pub.year));
      const details = pub.details ?? '';
      for (const name of ['publisher', 'series', 'volume'] as const)
        if (fields[name]) expect(details, name).toContain(fields[name]);
      if (fields.pages) expect(details).toContain(`pp. ${fields.pages.replace('--', '–')}`);
      else expect(details).not.toMatch(/pp\./);
      expect(fields.doi).toBe(doiOf(pub));
      // No field the entry lacks: no DOI line without a DOI, no volume without "vol.".
      if (!/vol\./.test(details)) expect(fields.volume).toBeUndefined();
      if (!pub.url) expect(fields.doi).toBeUndefined();

      const record = bibtex(pub);
      expect(record.startsWith(`@inproceedings{${bibtexKey(pub)},\n`)).toBe(true);
      expect(record.endsWith('\n}')).toBe(true);
      // Every line of the record is one of those fields, braces balanced.
      const lines = record.split('\n').slice(1, -1);
      expect(lines).toHaveLength(Object.keys(fields).length);
      for (const line of lines) {
        const [, name, value] = /^ {2}(\w+) *= \{(.*)\},?$/.exec(line) ?? [];
        expect(fields[name!], line).toBe(value);
        expect(value!.split('{').length, line).toBe(value!.split('}').length);
      }
    });
  }

  it('escapes BibTeX’s special characters and keeps the DOI as it is', () => {
    const fields = Object.fromEntries(
      bibtexFields({
        id: 'x',
        type: 'conference',
        authors: ['Rao, N.'],
        year: 2026,
        title: 'Tools & 100% of {them}',
        venue: 'Venue #1',
        url: 'https://doi.org/10.1000/a_b',
        firstAuthor: true,
        themes: [],
      }),
    );
    expect(fields.title).toBe('{Tools \\& 100\\% of \\{them\\}}');
    expect(fields.booktitle).toBe('Venue \\#1');
    expect(fields.doi).toBe('10.1000/a_b');
  });

  it('copies the citation as the list shows it, with the DOI’s address where there is one', () => {
    for (const pub of LISTED) {
      const venue = `${pub.venue}${pub.details ? `, ${pub.details}` : ''}.`;
      const doi = doiOf(pub);
      expect(citationText(pub), pub.id).toBe(
        `${joinAuthors(pub.authors)} (${pub.year}). ${pub.title}. ${venue}${doi ? ` https://doi.org/${doi}` : ''}`,
      );
    }
  });

  it('reads a DOI only from a doi.org link', () => {
    expect(doiOf({ url: 'https://doi.org/10.1145/3313831.3376331' })).toBe(
      '10.1145/3313831.3376331',
    );
    expect(doiOf({ url: 'https://example.org/10.1145/1' })).toBeUndefined();
    expect(doiOf({})).toBeUndefined();
  });
});

describe('the filters’ words and values (D112)', () => {
  it('names each theme as facts.md §5 does, and each with a page by its page’s id', () => {
    const overview = flat(SECTION_5).toLowerCase();
    for (const theme of PUB_FILTER_THEMES) {
      expect(overview, theme.label).toContain(theme.label.toLowerCase());
      expect(SECTION_5, theme.facts).toContain(`\n### ${theme.facts} `);
      if (!('publications' in theme))
        expect(
          THEMES.some((page) => page.id === theme.id),
          theme.id,
        ).toBe(true);
    }
    expect(new Set(PUB_FILTER_THEMES.map((theme) => theme.id)).size).toBe(PUB_FILTER_THEMES.length);
  });

  it('puts in §5.6 exactly the two papers facts.md §5.6 names, by their venues', () => {
    const named = section('\n### 5.6 ', '\n### 5.7 ');
    const theme = PUB_FILTER_THEMES.find((item) => item.facts === '5.6')!;
    // §5.6 names them short ("AAAI HCOMP 2020"); the list gives the full names (Dec 17, 2026).
    const byVenue = LISTED.filter((pub) => named.includes(`${pub.venueShort} ${pub.year}`)).map(
      (pub) => pub.id,
    );
    expect([...(theme as { publications: readonly string[] }).publications].sort()).toEqual(
      byVenue.sort(),
    );
    expect(byVenue).toHaveLength(2);
  });

  it('gives every listed paper a theme, its own themes first', () => {
    for (const pub of LISTED) {
      const themes = themesOf(pub);
      expect(themes.length, pub.id).toBeGreaterThan(0);
      for (const own of pub.themes) expect(themes, pub.id).toContain(own);
    }
    const study2 = LISTED.find((pub) => pub.factsNumber === 2)!;
    expect(themesOf(study2)).toEqual(['interest-identification', 'grounding']);
  });

  it('reads role, type and year from the entry', () => {
    for (const pub of LISTED) {
      const facets = facetsOf(pub);
      expect(facets.role).toBe(pub.firstAuthor ? 'first-author' : 'co-author');
      expect(facets.type).toBe(pub.type);
      expect(facets.year).toBe(String(pub.year));
      expect(PUB_FILTER_TYPES.map((type) => type.id)).toContain(facets.type);
      expect(PUB_FILTER_ROLES.map((role) => role.id)).toContain(facets.role);
    }
    expect(Object.values(PUB_FACET_LABELS)).toEqual(['Theme', 'My role', 'Type', 'Year']);
  });
});

describe('working papers (D112)', () => {
  it('lists none while facts.md calls nothing a working paper, and the page then hides the section', () => {
    expect(WORKING_PAPERS).toEqual([]);
    const page = read('src', 'pages', 'publications.astro');
    // The section, and its line in "On this page", only when there is something to list.
    expect(page.match(/workingPapers\.length > 0 \|\| inPreparation\.length > 0/g)).toHaveLength(2);
    // The manuscripts in preparation (D28) stay off: they are not working papers here.
    expect(FLAGS.showWorkingPapers).toBe(false);
    expect(PUBLICATIONS.filter((pub) => pub.type === 'in-preparation')).toHaveLength(2);
  });

  it('names no venue for a manuscript in preparation, in facts.md, the list or the Q&A', () => {
    const venue =
      /\b(?:ICALT|CHI|IUI|CSCW|UIST|NeurIPS|ICML|ICLR|EMNLP|ACL|NAACL|ICIDS|DTRUE|IEEE|ACM|AAAI|arXiv)\b|Transactions on|Journal of|target/i;
    const preparing = (text: string) =>
      flat(text)
        .split(/(?<=[.;])\s+/)
        .filter((sentence) => /in preparation/i.test(sentence));
    const sentences = [...preparing(FACTS), ...preparing(read('content', 'qa-library.yaml'))];
    expect(sentences.length).toBeGreaterThan(2);
    for (const sentence of sentences) expect(sentence).not.toMatch(venue);
    const start = SECTION_6.indexOf('In preparation (');
    expect(start).toBeGreaterThan(0);
    expect(flat(SECTION_6.slice(start, SECTION_6.indexOf('Optional', start)))).not.toMatch(venue);
    for (const pub of PUBLICATIONS.filter((item) => item.type === 'in-preparation'))
      expect(`${pub.title} ${pub.venue}`, pub.id).not.toMatch(venue);
  });

  it('shows a working paper’s status exactly as its build page has it, and names no venue', () => {
    for (const paper of WORKING_PAPERS) {
      const build = BUILDS.find((item) => item.id === paper.build)!;
      expect(build.data.datasheet.find((row) => row.label === 'Status')?.value).toBe(paper.status);
    }
    const page = read('src', 'pages', 'publications.astro');
    const group = page.slice(page.indexOf('<section aria-labelledby="pubs-working">'));
    const words = [
      ...WORKING_PAPERS.flatMap((paper) => [paper.name, paper.description, paper.status]),
      group.replace(/\{[^}]*\}/g, ''),
    ].join('\n');
    expect(words).not.toMatch(
      /\b(?:ICALT|CHI|IUI|CSCW|UIST|NeurIPS|ICML|ICLR|EMNLP|ACL|NAACL|ICIDS|DTRUE|IEEE|ACM|AAAI|arXiv)\b|under review|submitted|submission|accepted (?:at|to|by)|camera-ready|preprint|target/i,
    );
    expect(words).not.toMatch(/open[- ]source/i);
  });
});
