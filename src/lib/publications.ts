// The publications page's entries (D112, redesign brief 07): what each paper's filters, citation,
// BibTeX and DOI are, worked out from its own fields in src/content/publications.yaml and from
// nothing else. Pure functions (no astro:content), so tests/unit/publications-page.test.ts checks
// exactly what the page shows. A field the entry lacks gives no link and no BibTeX line: no DOI,
// no "DOI"; no pages, no `pages`.
import { PUB_FILTER_THEMES } from '../data/publications-page.ts';
import { joinAuthors } from './format.ts';

/** What these helpers read of a publication (a subset of src/content/schemas.ts). */
export interface CitablePublication {
  id: string;
  type: 'conference' | 'extended-abstract' | 'in-preparation';
  authors: readonly string[];
  year?: number | undefined;
  title: string;
  venue: string;
  details?: string | undefined;
  url?: string | undefined;
  firstAuthor: boolean;
  themes: readonly string[];
}

/** The facets of the filters, in the order the page shows them; each is a query parameter. */
export const PUB_FACETS = ['theme', 'role', 'type', 'year'] as const;
export type PubFacet = (typeof PUB_FACETS)[number];

/** The DOI of a publication whose link is a doi.org address, or undefined. */
export function doiOf(pub: Pick<CitablePublication, 'url'>): string | undefined {
  return /^https:\/\/doi\.org\/(10\.\d{4,9}\/\S+)$/.exec(pub.url ?? '')?.[1];
}

/** "first-author" or "co-author", the value of the role filter. */
export function roleOf(pub: Pick<CitablePublication, 'firstAuthor'>): string {
  return pub.firstAuthor ? 'first-author' : 'co-author';
}

/**
 * The theme filter's values for a publication: its own `themes` (research pages), and the
 * themes without a page that name it (facts.md §5.6 names its two papers).
 */
export function themesOf(pub: Pick<CitablePublication, 'id' | 'themes'>): string[] {
  return PUB_FILTER_THEMES.filter((theme) =>
    'publications' in theme
      ? (theme.publications as readonly string[]).includes(pub.id)
      : pub.themes.includes(theme.id),
  ).map((theme) => theme.id);
}

/** The value each facet has for a publication, as the page's data attributes carry them. */
export function facetsOf(pub: CitablePublication): Record<PubFacet, string> {
  return {
    theme: themesOf(pub).join(' '),
    role: roleOf(pub),
    type: pub.type,
    year: pub.year === undefined ? '' : String(pub.year),
  };
}

/**
 * The citation "Copy citation" copies: the authors, year, title and venue as the list shows
 * them, then the DOI's address where there is one.
 */
export function citationText(pub: CitablePublication): string {
  const year = pub.year === undefined ? '' : ` (${pub.year})`;
  const venue = `${pub.venue}${pub.details ? `, ${pub.details}` : ''}`;
  const doi = doiOf(pub);
  return `${joinAuthors(pub.authors)}${year}. ${pub.title}. ${venue}.${doi ? ` https://doi.org/${doi}` : ''}`;
}

/** What a `details` string ("Springer LNCS vol. 17343, pp. 144–163") says, part by part. */
export interface DetailParts {
  publisher?: string;
  series?: string;
  volume?: string;
  pages?: string;
  /** Parts these rules do not read; the BibTeX leaves them out rather than guess. */
  unread: string[];
}

export function detailParts(details: string | undefined): DetailParts {
  const parts: DetailParts = { unread: [] };
  for (const part of (details ?? '').split(/,\s*/).filter(Boolean)) {
    const pages = /^pp\. (\d+)–(\d+)$/.exec(part);
    if (pages) {
      parts.pages = `${pages[1]}--${pages[2]}`;
      continue;
    }
    const book = /^(Springer)(?: (LNCS))?(?: vol\. (\d+))?$/.exec(part);
    if (book) {
      parts.publisher = book[1]!;
      if (book[2]) parts.series = book[2];
      if (book[3]) parts.volume = book[3];
      continue;
    }
    // A publisher named alone, as Jimmy's citation of IEEE ICALT 2026 ends: "pp. 59–63. IEEE."
    if (part === 'IEEE') {
      parts.publisher = part;
      continue;
    }
    parts.unread.push(part);
  }
  return parts;
}

const STOP_WORDS = new Set(['a', 'an', 'the']);

/** A citation key in the usual style: first author's surname, year, first word of the title. */
export function bibtexKey(pub: CitablePublication): string {
  const surname = (pub.authors[0] ?? '')
    .split(',')[0]!
    .toLowerCase()
    .replace(/[^a-z]/g, '');
  const word =
    pub.title
      .split(/[\s-]+/)
      .map((w) => w.toLowerCase().replace(/[^a-z]/g, ''))
      .find((w) => w && !STOP_WORDS.has(w)) ?? '';
  return `${surname}${pub.year ?? ''}${word}`;
}

/** BibTeX's special characters, escaped in a field's value. */
function escapeBibtex(value: string): string {
  return value.replace(/[\\{}&%$#_]/g, (char) =>
    char === '\\' ? '\\textbackslash{}' : `\\${char}`,
  );
}

/**
 * The fields of an entry's BibTeX, each from one of its own fields: the authors, the title (in
 * double braces, so its capitals stay), the venue as the book's title, the year, and what its
 * `details` name (publisher, series, volume, pages) and its doi.org link.
 */
export function bibtexFields(pub: CitablePublication): Array<[string, string]> {
  const parts = detailParts(pub.details);
  const fields: Array<[string, string]> = [
    ['author', escapeBibtex(pub.authors.join(' and '))],
    ['title', `{${escapeBibtex(pub.title)}}`],
    ['booktitle', escapeBibtex(pub.venue)],
  ];
  if (pub.year !== undefined) fields.push(['year', String(pub.year)]);
  if (parts.publisher) fields.push(['publisher', parts.publisher]);
  if (parts.series) fields.push(['series', parts.series]);
  if (parts.volume) fields.push(['volume', parts.volume]);
  if (parts.pages) fields.push(['pages', parts.pages]);
  const doi = doiOf(pub);
  // biblatex reads `doi` verbatim, so its underscores stay as they are.
  if (doi) fields.push(['doi', doi]);
  return fields;
}

/** The entry's BibTeX: an @inproceedings record, for both kinds on the list (conference papers;
 *  extended abstracts, posters and workshop papers), since every one of them has a venue. */
export function bibtex(pub: CitablePublication): string {
  const fields = bibtexFields(pub);
  const width = Math.max(...fields.map(([name]) => name.length));
  const lines = fields.map(([name, value]) => `  ${name.padEnd(width)} = {${value}}`);
  return `@inproceedings{${bibtexKey(pub)},\n${lines.join(',\n')}\n}`;
}
