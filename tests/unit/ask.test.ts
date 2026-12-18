// /ask in its static mode: the Q&A library (content/qa-library.yaml) as the page shows it. Every
// shown answer is `ready`, at most 110 words, in the third person, with its numbers in facts.md,
// none of facts.md's VERIFY wording, and its sources pages of this site (never a placeholder
// portal); answers about the unbuilt portals say so; a dated answer waits for its day (content
// rule 9); the answer about the page says exactly what it does, and nothing calls the library
// reviewed before Jimmy has read it. The search itself is in tests/unit/ask-search.test.ts, the
// page in a browser in tests/e2e/ask.spec.ts (which also checks that each answer's numbers and
// names are on the pages it cites).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import * as ASK from '../../src/data/ask.ts';
import { ASK_CHIPS, ASK_PAGES } from '../../src/data/ask.ts';
import { SCENES } from '../../src/data/sketch-scenes.ts';
import { PERSON } from '../../src/data/site.ts';
import {
  MAX_ANSWER_WORDS,
  isShown,
  parseItem,
  readAskLibrary,
  shownAskItems,
  sourceLinks,
  splitSource,
  wordCount,
  type AskItem,
} from '../../src/lib/ask.ts';
import { inFacts, numbersIn } from './facts-numbers.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');
const FACTS = read('content', 'facts.md');
/** The day this test runs, as the build that ships the page would see it. */
const NOW = new Date();
const ALL = readAskLibrary(ROOT);
const SHOWN = shownAskItems(NOW, ROOT);

/** The portals that are still "Coming soon" pages: never a source. */
const PLACEHOLDERS = ['/hands/', '/life/'];

const isDraft = (file: string) => /^draft:\s*true$/m.test(read(file));

/** The file that makes a page an answer cites, or null if no page of this site is there. */
function pageFile(source: string): string | null {
  const { path, fragment } = splitSource(source);
  if (fragment) {
    // Only a scene on /scenes/ may be named by its fragment.
    if (path !== '/scenes/' || !SCENES.some((scene) => `sk-${scene.id}` === fragment)) return null;
    return ASK_PAGES['/scenes/']!.file;
  }
  const fixed = ASK_PAGES[path];
  if (fixed) return fixed.file;
  const build = /^\/builds\/([a-z0-9-]+)\/$/.exec(path);
  if (build)
    for (const ext of ['md', 'mdx']) {
      const file = join('src', 'content', 'builds', `${build[1]}.${ext}`);
      if (existsSync(join(ROOT, file)) && !isDraft(file)) return file;
    }
  const theme = /^\/research\/([a-z0-9-]+)\/$/.exec(path);
  if (theme)
    for (const ext of ['md', 'mdx']) {
      const file = join('src', 'content', 'themes', `${theme[1]}.${ext}`);
      if (existsSync(join(ROOT, file))) return file;
    }
  return null;
}

describe('the Q&A library (content/qa-library.yaml)', () => {
  it('parses, with unique ids and known fields', () => {
    expect(ALL.length).toBeGreaterThan(30);
    expect(new Set(ALL.map((item) => item.id)).size).toBe(ALL.length);
    expect(() => parseItem({ id: 'x', q: 'Q?', a: 'A.', sources: [], status: 'ok' }, 0)).toThrow();
    expect(() =>
      parseItem(
        { id: 'x', q: 'Q?', a: 'A.', sources: [], audience: [], status: 'ready', extra: 1 },
        0,
      ),
    ).toThrow(/unknown field/);
  });

  it('says in its header what is live, and that Jimmy has not read the answers yet', () => {
    const header = read('content', 'qa-library.yaml').split('\nitems:')[0]!;
    expect(header).toContain('the static mode only');
    expect(header).toContain('Nothing typed leaves the browser or is stored');
    expect(header).toContain('No\n# AI model answers a visitor');
    expect(header).toContain('The live mode (S8, a Worker with Claude) is not built');
    expect(header).toContain('Jimmy has not yet read these answers one by one');
    expect(header).not.toMatch(/DRAFT|Jimmy reviews every answer|writes or picks/);
  });

  it('shows only items marked ready', () => {
    expect(SHOWN.length).toBeGreaterThan(25);
    for (const item of SHOWN) expect(item.status, item.id).toBe('ready');
    const hidden = ALL.filter((item) => item.status !== 'ready').map((item) => item.id);
    for (const id of hidden) expect(SHOWN.map((item) => item.id)).not.toContain(id);
    // The answers still waiting on Jimmy, among them the class study (content rule 12), stay off
    // the page. The status line's answer is `availability` since D117 (Dec 17, 2026).
    expect(hidden).toEqual(expect.arrayContaining(['reusable', 'class-study', 'how-built']));
    expect(SHOWN.map((item) => item.id)).toContain('availability');
  });
});

describe('every answer /ask shows', () => {
  it(`has at most ${MAX_ANSWER_WORDS} words`, () => {
    for (const item of SHOWN)
      expect(wordCount(item.a), item.id).toBeLessThanOrEqual(MAX_ANSWER_WORDS);
  });

  it('speaks of Jimmy in the third person', () => {
    for (const item of SHOWN) {
      expect(item.a, item.id).not.toMatch(/\b(?:I|I'm|I’m|I've|I’ve|my|me|mine|we|our|us)\b/);
      expect(item.q, item.id).not.toMatch(/\b(?:I|my|we|our)\b(?! (?:contact|see|find))/);
    }
  });

  it('has every number in facts.md, and no draft markers', () => {
    for (const item of SHOWN) {
      const missing = numbersIn(item.a).filter((number) => !inFacts(number, FACTS));
      expect(missing, item.id).toEqual([]);
      expect(`${item.q} ${item.a}`, item.id).not.toMatch(/TODO|VERIFY|DRAFT/);
    }
  });

  it('names the bachelor’s degree as Jimmy settled it, and leaves out the honor facts.md marks VERIFY (§4)', () => {
    // Jimmy, Dec 18, 2026 (D118): "B.Eng., Optical and Electrical Information Engineering", as his
    // resumes write it. The source of "Summa Cum Laude" still waits on VERIFY.
    const education = FACTS.slice(FACTS.indexOf('## 4. Education'), FACTS.indexOf('## 5.'));
    expect(education).toMatch(/Summa Cum Laude \(\*\*VERIFY\*\*/);
    expect(education).toContain(
      '- B.Eng., Optical and Electrical Information Engineering — Huazhong',
    );
    for (const item of SHOWN)
      expect(item.a, item.id).not.toMatch(/Optoelectronic|\bB\.\s?S\.|Summa Cum Laude/i);
    const background = SHOWN.find((item) => item.id === 'background')!;
    expect(background.a).toMatch(
      /^A B\.Eng\. in Optical and Electrical Information Engineering from Huazhong University/,
    );
  });

  it('keeps the §5.2 caveat beside the grounding numbers', () => {
    const grounded = SHOWN.filter((item) => /44\.7|59\.6/.test(item.a));
    expect(grounded.length).toBeGreaterThan(0);
    for (const item of grounded)
      expect(item.a, item.id).toMatch(/not necessarily false|doesn't mean false|not .*false/);
  });

  it('cites pages of this site that exist, never a placeholder portal', () => {
    for (const item of SHOWN) {
      expect(item.sources.length, item.id).toBeGreaterThan(0);
      for (const source of item.sources) {
        expect(PLACEHOLDERS, `${item.id} → ${source}`).not.toContain(splitSource(source).path);
        const file = pageFile(source);
        expect(file, `${item.id} → ${source}`).not.toBeNull();
        expect(existsSync(join(ROOT, file!)), `${item.id} → ${file}`).toBe(true);
      }
    }
  });

  it('says plainly that the Hands and Life & You portals are still being built', () => {
    const portals = SHOWN.filter((item) =>
      /\bHands portal\b|Life & You|\/hands\/|\/life\//.test(
        `${item.q} ${item.a} ${item.sources.join(' ')}`,
      ),
    );
    expect(portals.map((item) => item.id).sort()).toEqual(['about-hands', 'about-life']);
    for (const item of portals) {
      expect(item.a, item.id).toMatch(/^It is still being built, so it is not on this site yet\./);
      expect(item.sources, item.id).not.toEqual(expect.arrayContaining(PLACEHOLDERS));
    }
  });

  it('describes this page as it is: stored answers, a search in the browser, no AI model', () => {
    const about = SHOWN.find((item) => item.id === 'about-this-assistant')!;
    expect(about.a).toMatch(/^No AI model answers your question here\./);
    expect(about.a).toContain('The answers were written in advance from this site');
    expect(about.a).toContain('searches these answers in your browser');
    expect(about.a).toContain('Nothing you type leaves your browser or is stored');
    // Sessions drafted the answers, so no line may say that no AI model wrote them, and none
    // may say Jimmy reviewed them before he has.
    expect(about.a).not.toMatch(/reviewed|Claude|live mode|writes|wrote/);
  });

  it('never says the answers were reviewed, or that no AI model wrote them', () => {
    const words = [
      ASK.ASK_TITLE,
      ASK.ASK_DESCRIPTION,
      ASK.ASK_LEDE,
      ASK.ASK_SEARCH_NOTE,
      ASK.ASK_HINT,
      read('src', 'pages', 'ask.astro'),
      ...SHOWN.map((item) => item.a),
    ].join('\n');
    // ("Peer-reviewed papers" is about the papers.)
    expect(words).not.toMatch(
      /(?<!peer-)\breviewed\b|writes (?:or picks )?the answers|writes an answer/i,
    );
    expect(ASK.ASK_SEARCH_NOTE).toContain(
      'No AI model answers it: the answers were written in advance.',
    );
  });

  it('gives the conferred degree of facts.md §2, and the one public email address', () => {
    const who = SHOWN.find((item) => item.id === 'who')!;
    expect(FACTS.replace(/\s+/g, ' ')).toContain(
      '- Ph.D., Human-Centered Computing, University of Florida, December 2026 (Jimmy, Dec 15, 2026) (Dept.',
    );
    expect(who.a).toMatch(
      /^Nanjie \(Jimmy\) Rao, Ph\.D\., is a human-computer interaction researcher who earned his doctorate in Human-Centered Computing at the University of Florida \(December 2026\)\./,
    );
    for (const item of SHOWN)
      expect(item.a, item.id).not.toMatch(
        /(?:Ph\.D\.|PhD|doctoral) candidate|finishing his|will be granted|to be conferred|receives his Ph\.D\./i,
      );
    const contact = SHOWN.find((item) => item.id === 'contact')!;
    expect(contact.a).toContain(PERSON.email!);
    for (const item of SHOWN)
      for (const address of item.a.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? [])
        expect(address.replace(/\.$/, ''), item.id).toBe(PERSON.email);
  });

  it('leaves out what facts.md does not hold (D60’s dropped claims, the city, the blog)', () => {
    const text = SHOWN.map((item) => item.a).join('\n');
    expect(text).not.toMatch(/go-to person|Miami|IRB-approved|PDF download/);
    expect(text).not.toMatch(/appears in this site's blog/);
  });
});

describe('a dated answer (content rule 9)', () => {
  const dated = ALL.filter((item) => item.date);

  it('carries the date of its event, as the talks list gives it', () => {
    expect(dated.map((item) => item.id)).toEqual(['talk-dtrue']);
    const talks = parseYaml(read('src', 'content', 'talks.yaml')) as Array<{
      id: string;
      startDate?: string;
    }>;
    expect(dated[0]!.date).toBe(talks.find((talk) => talk.id === 'dtrue-2026')!.startDate);
    expect(dated[0]!.q).toBe('What did he present at DTRUE 2026?');
    expect(dated[0]!.a).toMatch(/^He presented /);
  });

  it('shows only once its day has passed, since it tells the event in the past tense', () => {
    const item = dated[0]!;
    expect(isShown(item, new Date('2026-11-19T12:00:00Z'))).toBe(false);
    expect(isShown(item, new Date('2026-11-20T23:00:00Z'))).toBe(false);
    expect(isShown(item, new Date('2026-11-21T01:00:00Z'))).toBe(true);
    expect(isShown({ ...item, status: 'hidden' } as AskItem, new Date('2027-01-01'))).toBe(false);
  });
});

describe('the chips and the sources’ names', () => {
  it('suggest shown questions for each audience, once each', () => {
    expect(ASK_CHIPS.map((group) => group.audience)).toEqual([
      'general',
      'faculty',
      'industry',
      'students',
    ]);
    for (const group of ASK_CHIPS) {
      expect(new Set(group.ids).size, group.audience).toBe(group.ids.length);
      for (const id of group.ids) {
        const item = SHOWN.find((entry) => entry.id === id);
        expect(item, `${group.audience}: ${id}`).toBeDefined();
        expect(item!.audience, `${group.audience}: ${id}`).toContain(group.audience);
      }
    }
  });

  it('name each page an answer cites, and stop the build on any other', () => {
    const pages = new Map(Object.entries(ASK_PAGES).map(([path, page]) => [path, page.title]));
    const fragments = new Map([['/scenes/#sk-puppet', 'Sketch scene']]);
    const item = SHOWN.find((entry) => entry.id === 'cv')!;
    expect(sourceLinks(item, pages, fragments)).toEqual([{ href: '/cv/', title: 'CV' }]);
    expect(() => sourceLinks({ ...item, sources: ['/hands/'] }, pages, fragments)).toThrow(
      /not a page/,
    );
    expect(() => sourceLinks({ ...item, sources: ['/scenes/#sk-none'] }, pages, fragments)).toThrow(
      /not a page/,
    );
    for (const page of Object.values(ASK_PAGES))
      expect(existsSync(join(ROOT, page.file)), page.file).toBe(true);
  });
});

describe('the page and the sitemap', () => {
  it('replaces the Coming soon page and is indexed', () => {
    const page = read('src', 'pages', 'ask.astro');
    expect(page).not.toMatch(/ComingSoon|noindex/);
    const config = read('astro.config.mjs');
    const list = /const NOT_IN_SITEMAP = \[([^\]]*)\]/.exec(config)![1]!;
    expect(list).not.toContain('/ask/');
    expect(list).toContain('/hands/');
  });

  it('keeps the query in the browser: no storage, no request, no address', () => {
    // The code, without its comments (which say what it never does).
    const script = (read('src', 'scripts', 'ask.ts') + read('src', 'lib', 'ask-search.ts'))
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/\s\/\/ .*$/gm, '');
    expect(script).not.toMatch(
      /localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon|history\.(?:push|replace)State|location\.(?:search|href\s*=|assign|replace)/,
    );
    expect(script).not.toMatch(/import\(/);
  });

  it('ships MiniSearch 7.2.0, pinned exactly', () => {
    const pkg = JSON.parse(read('package.json')) as { dependencies: Record<string, string> };
    expect(pkg.dependencies.minisearch).toBe('7.2.0');
  });
});
