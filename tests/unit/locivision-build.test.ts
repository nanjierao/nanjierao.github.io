// LociVision's build page in depth (D102): the spatial reading's retrieval, the local MCP server,
// the Worker's request lock, the tests and the AWS variant, from Jimmy's Build Fact Sheet of
// Dec 4, 2026 and his public AWS repository (facts.md §7). Every number the page shows is in
// facts.md; the app's CI and the demo's own tests are never added up; and the page says what the
// code shows (cosine search, not hybrid) and nothing private.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');

const FACTS = read('content', 'facts.md');
/** facts.md §7's LociVision block, on one line without emphasis or code marks. */
const LOCI = (() => {
  const start = FACTS.indexOf('LociVision (D92). Source:');
  return FACTS.slice(start, FACTS.indexOf('Development clips (D85)', start))
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ');
})();

const FILE = read('src', 'content', 'builds', 'locivision.md');
const [, FRONT, BODY] = FILE.split(/^---$/m) as [string, string, string];
/** What a visitor reads in the body: tags and code marks out, spaces collapsed. */
const TEXT = BODY.replace(/<[^>]+>/g, ' ')
  .replace(/`/g, '')
  .replace(/\s+/g, ' ')
  .trim();

describe("LociVision's build page in depth (D102)", () => {
  it('shows only numbers that facts.md §7 holds for LociVision', () => {
    const missing = [...TEXT.matchAll(/\d+(?:[.,]\d+)*/g)]
      .map(([number]) => number)
      .filter((number) => !LOCI.includes(number));
    expect(missing).toEqual([]);
  });

  it('counts the app’s CI and the demo’s own tests apart, never as one total', () => {
    for (const count of ['411 tests', '171 tests', '555 checks', '18 tests', '188 tests'])
      expect(TEXT).toContain(count);
    // Any sum of them (1,137 in CI; 1,154 or 1,172 with the demo's) would be a number facts.md
    // does not hold, and the test above would fail; these are the ones that went round.
    expect(TEXT).not.toMatch(/1,1\d\d/);
    expect(TEXT).toContain('the two sets are counted apart');
  });

  it('says what the code shows, and nothing private', () => {
    // The AWS repository's search is cosine similarity with category filters (facts.md §7).
    expect(TEXT).toContain('Qdrant top-K cosine search over sentence-transformers embeddings');
    expect(TEXT).not.toMatch(/hybrid/i);
    // No tool outside the Fact Sheet, no hash or version id, no corpus file name, and no second
    // address for the demo. (The private repository's name is never written here, not even in a
    // test: the scan against the local list below covers it.)
    expect(TEXT).not.toMatch(/voyage|5fecd4b6098e|98ef7e1a|\.txt\b|workers\.dev|github\.com/i);
    // No user study: the one result is an offline test of a component.
    expect(TEXT).toContain('No user study yet.');
    expect(FRONT).toContain("{ label: Status, value: 'System built; no user study yet' }");
    expect(LOCI).toContain(
      'The retrieval test (an offline test of one component, not the user study',
    );
  });

  it('keeps the limits the Fact Sheet lists', () => {
    for (const limit of [
      'agents, not people, checked the situating sentences, the folding table and the rerank verdicts',
      'Ask and the notes import run in your browser by search and rules, not by a model',
      'The hourly limit is not atomic and does not cover rotating IPv6 addresses',
      'Retrieval is lexical only',
      'The Book of Burial is about graves, so reading a room through it is an analogy',
    ])
      expect(TEXT).toContain(limit);
  });
});

// With LOCIVISION_FORBIDDEN_STRINGS set to a local copy of the private list of household strings
// (one per line, "#" for comments; never committed here), the page is scanned for them, as
// tests/unit/locivision-demo.test.ts scans the old demo address. It reports the list's line
// number, never the string. Without it the scan is skipped.
const LIST = process.env.LOCIVISION_FORBIDDEN_STRINGS;
it.skipIf(!LIST)('the build page contains none of the forbidden strings (local list)', () => {
  const strings = readFileSync(LIST!, 'utf8')
    .split('\n')
    .map((line, index) => ({ line: index + 1, value: line }))
    .filter(({ value }) => value && !value.startsWith('#'));
  expect(strings.length).toBeGreaterThan(0);
  // The one repository the page links (D100) carries the public account name; the rest of the
  // file is scanned as it is.
  const { code } = parseYaml(FRONT) as { code: { href: string } };
  const scanned = FILE.replace(code.href, '');
  const found = strings
    .filter(({ value }) => scanned.includes(value))
    .map(({ line }) => `forbidden string on line ${line}`);
  expect(found).toEqual([]);
});

describe('the home page Topics (D102)', () => {
  const words = (
    parseYaml(read('content', 'wordcloud.yaml')) as {
      words: Array<{ text: string; portal: string; link: string; blurb?: string }>;
    }
  ).words;

  it('lists LociVision under Building and sensing, each word linking its build page', () => {
    const loci = words.filter((word) => word.link === '/builds/locivision/');
    expect(loci.map((word) => word.text)).toEqual([
      'vision LLMs',
      'grounded retrieval',
      'MCP',
      'Amazon Bedrock',
    ]);
    for (const word of loci) expect(word.portal, word.text).toBe('hands');
  });

  it('names as research methods only those facts.md ties to a study (no GEE or jackknife)', () => {
    const mixed = words.find((word) => word.text === 'mixed methods')!;
    expect(mixed.blurb).toBe(
      'Qualitative coding with a second coder, plus ANCOVA, t-tests and multiple-comparison control.',
    );
    const methods = (
      parseYaml(read('content', 'qa-library.yaml')) as { items: Array<{ id: string; a: string }> }
    ).items.find((item) => item.id === 'methods')!;
    for (const text of [mixed.blurb!, methods.a])
      expect(text).not.toMatch(/\bGEE\b|jackknife|bootstrap|estimating equations/i);
    // On /cv, Jimmy dropped GEE and jackknife and kept bootstrap (D103; tests/unit/content.test.ts).
    expect(FACTS).toContain('So the site no longer names them as his research');
  });
});
