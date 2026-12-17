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

  it('give the test counts Jimmy gave on Dec 17, 2026, with his total', () => {
    const counts = { '411 tests': 411, '192 tests': 192, '555 assertions': 555, '19 tests': 19 };
    for (const count of Object.keys(counts)) expect(FENGSHUI.text).toContain(count);
    // His total is the sum of the four, and the only total either page gives.
    expect(Object.values(counts).reduce((sum, n) => sum + n, 0)).toBe(1177);
    expect(FENGSHUI.text).toContain('1,177 automated tests across LociVision and its Worker');
    expect(LOCIVISION.body).toContain('1,177 automated tests across the app and its Worker');
    for (const { text } of Object.values(BOTH))
      for (const total of text.match(/1,1\d\d/g) ?? []) expect(total).toBe('1,177');
    // The Dec 4 counts are gone from the pages, and facts.md holds the new ones.
    for (const old of ['171 tests', '188 tests', '18 tests', '555 checks'])
      expect(FENGSHUI.text).not.toContain(old);
    const facts = readFileSync(join(ROOT, 'content', 'facts.md'), 'utf8').replace(/\*\*/g, '');
    expect(facts.replace(/\s+/g, ' ')).toContain(
      'The automated tests across LociVision and its Worker now number 1,177 (his word, the same day): 411 backend tests (pytest), 12 of them FastMCP tests; 192 frontend tests (Vitest); 555 API contract assertions; and 19 Cloudflare Worker tests.',
    );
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

describe('the two pages say what the demos do (Jimmy, Dec 11, 2026: "改掉对不上的说明")', () => {
  type Front = {
    summary: string;
    datasheet: Array<{ label: string; value: string }>;
    live: { href: string; note: string; start?: string[] };
    story?: Array<{ label: string; text: string }>;
  };
  const front = (slug: 'locivision' | 'fengshui-hci') => BOTH[slug].data as unknown as Front;
  const row = (slug: 'locivision' | 'fengshui-hci', label: string) =>
    front(slug).datasheet.find((item) => item.label === label)!.value;
  /** Every word a visitor reads in the front matter: summary, opening, datasheet, note, steps. */
  const shown = (slug: 'locivision' | 'fengshui-hci') => {
    const { summary, story, datasheet, live } = front(slug);
    return [
      summary,
      ...(story ?? []).flatMap((part) => [part.label, part.text]),
      ...datasheet.map((item) => item.value),
      live.note,
      ...(live.start ?? []),
    ];
  };

  it('show only numbers that facts.md §7 holds for LociVision, in the front matter too', () => {
    for (const slug of ['locivision', 'fengshui-hci'] as const) {
      const missing = shown(slug)
        .flatMap((text) => [...text.matchAll(/\d+(?:[.,]\d+)*/g)].map(([number]) => number))
        .filter((number) => !LOCI.includes(number));
      expect(missing, slug).toEqual([]);
    }
  });

  it('call the six other sample pictures what they are, as observed on Dec 11, 2026', () => {
    for (const slug of ['locivision', 'fengshui-hci'] as const)
      for (const text of [...shown(slug), BOTH[slug].text])
        expect(text, slug).not.toMatch(/illustration|placeholder/i);
    expect(row('locivision', 'Demo')).toContain(
      'Its ten sample pictures are four real photos of everyday spaces, with their metadata removed, and six images made from three of them: three with the 4 × 4 grid drawn on and three thumbnails.',
    );
    expect(LOCIVISION.text).toContain(
      'four of its ten sample pictures are real photos, with their metadata removed, and the other six are made from three of them',
    );
    expect(LOCI).toContain(
      '10 JPEG pictures, 4 photos and 6 images made from 3 of them (3 with the 4 × 4 grid drawn on, 3 thumbnails)',
    );
    // Jimmy's own words of Dec 4 stay as the source, with the correction beside them.
    expect(LOCI).toContain('6 张插画/占位图');
    expect(LOCI).toContain(
      "Observed in the served sample files on Dec 11, 2026; corrected on Jimmy's word to fix descriptions that did not match",
    );
  });

  it('name the model each sample shows, and stream only the spatial reading', () => {
    expect(row('locivision', 'Model')).toBe(
      'claude-sonnet-5-5, for the live photo readings and for the sample photo records made in advance. The sample notes import made in advance names claude-opus-5-5 in its own header',
    );
    expect(LOCI).toContain(
      'the notes-import proposal made in advance shows claude-opus-5-5 in its own header',
    );
    // The photo reading (/api/vision) answers in one piece; only /api/reading streams.
    expect(row('locivision', 'Stack')).toContain(
      'its reading comes back in one piece, not streamed',
    );
    expect(row('locivision', 'Stack')).not.toMatch(/stream through/);
    expect(row('fengshui-hci', 'Stack')).toContain('only the live readings stream through');
    expect(LOCI).toContain(
      'The photo reading (/api/vision) answers in one piece, one JSON answer; only the spatial reading (/api/reading) streams.',
    );
  });

  it('say what the first load costs, beside "Try it" (measured Dec 11, 2026)', () => {
    for (const slug of ['locivision', 'fengshui-hci'] as const)
      expect(front(slug).live.note, slug).toContain(
        'The first visit downloads about 17 MB (Python running in your browser). On home broadband that takes about 10 to 25 seconds. Later visits take about 9 seconds.',
      );
  });

  it('give LociVision a newcomer’s first steps, in the words the demo shows on screen', () => {
    const steps = front('locivision').live.start!;
    expect(steps).toHaveLength(3);
    expect(steps[0]).toMatch(/^Wait for the first load: about 17 MB/);
    expect(steps[1]).toContain('open the pin “Garage metal shelf”, the one with a photo layer');
    expect(steps[1]).toContain('switch to “Z-Stack”');
    expect(steps[2]).toMatch(/^Open “To review”, choose “Resume”.*press “Save”/);
    // Each name on screen is one facts.md records as observed.
    for (const name of ['"Garage metal shelf"', '"Z-Stack"', 'review (3)"', '"Resume"', '"Save"'])
      expect(LOCI, name).toContain(name);
    expect(front('fengshui-hci').live.start).toBeUndefined();
  });

  it('open the spatial reading in plain words, with the specialist words after', () => {
    const summary = front('fengshui-hci').summary;
    // Three short sentences: what the reading is, what each card holds, what a visitor does.
    const sentences = summary.split(/(?<=\.) /);
    expect(sentences).toHaveLength(3);
    for (const sentence of sentences) expect(sentence.split(' ').length).toBeLessThanOrEqual(20);
    expect(summary).toBe(
      'Claude looks at a room photo and writes cards about parts of it. Each leads with a plain takeaway, then cites feng shui classics and current research; none tells fortunes. Open a sample reading or send your own photo.',
    );
    expect(summary).not.toMatch(/HCI|environmental|Wikisource|knowledge base|controlled|BM25/);
    // The specialist words open the text.
    expect(FENGSHUI.text).toMatch(
      /^In more detail: the spatial reading is a controlled reading of one photo of a room, which cites only a checked knowledge base\./,
    );
  });

  it('say the second sample photo has no reading made in advance', () => {
    const demo = row('fengshui-hci', 'Demo');
    expect(demo).not.toMatch(/switch sample photos/i);
    expect(demo).toContain('one of the two readings Claude made of it in advance');
    expect(demo).toContain(
      'A second sample photo has no reading made in advance: reading it, like reading a photo of your own room, is a live send.',
    );
    expect(LOCI).toContain('The second sample photo has no reading made in advance');
    expect(LOCI).toContain('two readings made in advance, both of the first sample photo');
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
