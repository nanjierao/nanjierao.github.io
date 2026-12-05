// LociVision's build pages in depth (D102), two since the demo split (D104): /builds/locivision/
// keeps the home inventory, the photo reading's request lock and the AWS variant;
// /builds/fengshui-hci/ has the spatial reading's retrieval, the local MCP server and the tests.
// All of it is from Jimmy's Build Fact Sheet of Dec 4, 2026, his messages that day and his public
// AWS repository (facts.md §7). Every number the pages show is in facts.md; the app's CI and the
// demo's own tests are never added up; and the pages say what the code shows (cosine search, not
// hybrid) and nothing private.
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

/** A build page: its front matter, parsed and as text, and what a visitor reads in its body. */
function page(slug: string) {
  const file = read('src', 'content', 'builds', `${slug}.md`);
  const [, front, body] = file.split(/^---$/m) as [string, string, string];
  return {
    file,
    front,
    data: parseYaml(front) as { live: { href: string }; code?: { href: string } },
    body,
    // Tags and code marks out, spaces collapsed.
    text: body
      .replace(/<[^>]+>/g, ' ')
      .replace(/`/g, '')
      .replace(/\s+/g, ' ')
      .trim(),
  };
}
const LOCIVISION = page('locivision');
const FENGSHUI = page('fengshui-hci');
const BOTH = { locivision: LOCIVISION, 'fengshui-hci': FENGSHUI };

describe('LociVision and its spatial reading, on two build pages (D102, D104)', () => {
  it('show only numbers that facts.md §7 holds for LociVision', () => {
    for (const [slug, { text }] of Object.entries(BOTH)) {
      const missing = [...text.matchAll(/\d+(?:[.,]\d+)*/g)]
        .map(([number]) => number)
        .filter((number) => !LOCI.includes(number));
      expect(missing, slug).toEqual([]);
    }
  });

  it('each link their own path of the one Worker, and each other once', () => {
    expect(LOCIVISION.data.live.href).toBe(
      'https://locivision-demo.raon-3fc.workers.dev/demos/locivision/',
    );
    expect(FENGSHUI.data.live.href).toBe(
      'https://locivision-demo.raon-3fc.workers.dev/demos/fengshui/',
    );
    expect(FENGSHUI.data.code, 'the AWS repository is linked from LociVision only').toBeUndefined();
    expect(LOCIVISION.body.match(/\]\(\/builds\/fengshui-hci\/\)/g)).toHaveLength(1);
    expect(FENGSHUI.body.match(/\]\(\/builds\/locivision\/\)/g)).toHaveLength(1);
    // Both say they share the code, the Worker and its hourly limit.
    expect(LOCIVISION.text).toContain(
      'on the same Cloudflare Worker and within the same hourly limit',
    );
    expect(FENGSHUI.text).toContain(
      'the two demos run on the same code and the same Cloudflare Worker, and share its hourly limit',
    );
    expect(LOCIVISION.front).toContain("a limit shared with the spatial reading''s demo");
    expect(FENGSHUI.front).toContain("Live readings share LociVision''s limit of 10 Claude calls");
  });

  it('keep the spatial reading on its own page, and LociVision’s page on the home inventory', () => {
    for (const heading of [
      '## How the spatial reading works',
      '## Checking quotations: a local MCP server',
      '## Tests',
    ]) {
      expect(FENGSHUI.body, heading).toContain(heading);
      expect(LOCIVISION.body, heading).not.toContain(heading);
    }
    expect(LOCIVISION.text).not.toMatch(/BM25|Recall@5|FastMCP|\/api\/reading|situating/);
    for (const step of [
      'Pins on a floor plan mark where things are kept',
      'a 4 × 4 grid drawn over the photo (columns A to D, rows 1 to 4)',
      'stays on record as buried, not gone',
      'Nothing is saved until you confirm a draft.',
    ])
      expect(LOCIVISION.text).toContain(step);
    expect(LOCIVISION.body).toContain('## The AWS Bedrock variant');
    expect(LOCIVISION.body).toContain('<a href="/builds/fengshui-hci/#tests">');
  });

  it('count the app’s CI and the demo’s own tests apart, never as one total', () => {
    for (const count of ['411 tests', '171 tests', '555 checks', '18 tests', '188 tests'])
      expect(FENGSHUI.text).toContain(count);
    // Any sum of them (1,137 in CI; 1,154 or 1,172 with the demo's) would be a number facts.md
    // does not hold, and the test above would fail; these are the ones that went round.
    for (const { text } of Object.values(BOTH)) expect(text).not.toMatch(/1,1\d\d/);
    expect(FENGSHUI.text).toContain('the two sets are counted apart');
    expect(FENGSHUI.text).toContain('The counts are from Dec 4, 2026, before the demo was split');
  });

  it('say what the code shows, and nothing private', () => {
    // The AWS repository's search is cosine similarity with category filters (facts.md §7).
    expect(LOCIVISION.text).toContain(
      'Qdrant top-K cosine search over sentence-transformers embeddings',
    );
    for (const [slug, { text, front }] of Object.entries(BOTH)) {
      expect(text, slug).not.toMatch(/hybrid/i);
      // No tool outside the Fact Sheet, no hash or version id, no corpus file name, and no
      // second address for a demo. (The private repository's name is never written here, not
      // even in a test: the scan against the local list below covers it.)
      expect(text, slug).not.toMatch(
        /voyage|5fecd4b6098e|98ef7e1a|\.txt\b|workers\.dev|github\.com/i,
      );
      // No user study: the one result is an offline test of a component.
      expect(text, slug).toContain('No user study yet.');
      expect(front, slug).toContain("{ label: Status, value: 'System built; no user study yet' }");
    }
    expect(LOCI).toContain(
      'The retrieval test (an offline test of one component, not the user study',
    );
  });

  it('keep the limits the Fact Sheet lists', () => {
    for (const limit of [
      'agents, not people, checked the situating sentences, the folding table and the rerank verdicts',
      'Retrieval is lexical only',
      'The Book of Burial is about graves, so reading a room through it is an analogy',
      'The hourly limit is not atomic and does not cover rotating IPv6 addresses',
    ])
      expect(FENGSHUI.text).toContain(limit);
    for (const limit of [
      'Ask and the notes import run in your browser by search and rules, not by a model',
      'The hourly limit is not atomic and does not cover rotating IPv6 addresses',
    ])
      expect(LOCIVISION.text).toContain(limit);
  });
});

// With LOCIVISION_FORBIDDEN_STRINGS set to a local copy of the private list of household strings
// (one per line, "#" for comments; never committed here), both pages are scanned for them, as
// tests/unit/locivision-demo.test.ts scans the old demo address. It reports the list's line
// number, never the string. Without it the scan is skipped.
const LIST = process.env.LOCIVISION_FORBIDDEN_STRINGS;
it.skipIf(!LIST)('the two build pages contain none of the forbidden strings (local list)', () => {
  const strings = readFileSync(LIST!, 'utf8')
    .split('\n')
    .map((line, index) => ({ line: index + 1, value: line }))
    .filter(({ value }) => value && !value.startsWith('#'));
  expect(strings.length).toBeGreaterThan(0);
  for (const [slug, { file, data }] of Object.entries(BOTH)) {
    // The one repository LociVision's page links (D100) carries the public account name; the
    // rest of each file is scanned as it is.
    const scanned = data.code ? file.replace(data.code.href, '') : file;
    const found = strings
      .filter(({ value }) => scanned.includes(value))
      .map(({ line }) => `forbidden string on line ${line}`);
    expect(found, slug).toEqual([]);
  }
});

describe('the "Things I want to try" card on feng shui (D104)', () => {
  it('is piloting, and links the spatial reading’s page', () => {
    const idea = (
      parseYaml(read('content', 'ideas.yaml')) as {
        ideas: Array<{ id: string; status: string; links?: string[] }>;
      }
    ).ideas.find((item) => item.id === 'fengshui-hci-ai')!;
    expect(idea.status).toBe('piloting');
    expect(idea.links?.[0]).toBe('/builds/fengshui-hci/');
  });
});

describe('the home page Topics (D102)', () => {
  const words = (
    parseYaml(read('content', 'wordcloud.yaml')) as {
      words: Array<{ text: string; portal: string; link: string; blurb?: string }>;
    }
  ).words;

  it('lists LociVision under Building and sensing, each word linking the page it is about (D104)', () => {
    const on = (link: string) =>
      words.filter((word) => word.link === link).map((word) => word.text);
    expect(on('/builds/locivision/')).toEqual(['vision LLMs', 'Amazon Bedrock']);
    expect(on('/builds/fengshui-hci/')).toEqual(['grounded retrieval', 'MCP']);
    for (const text of ['vision LLMs', 'grounded retrieval', 'MCP', 'Amazon Bedrock'])
      expect(words.find((word) => word.text === text)!.portal, text).toBe('hands');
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
