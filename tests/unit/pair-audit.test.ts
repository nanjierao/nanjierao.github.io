// PairAudit (D107): the sandbox this site serves at /demos/pair-audit/ and its build page,
// /builds/pair-audit/. Jimmy's numbers (facts.md §5.11, Dec 9, 2026) in plain words (CLAUDE.md
// content rule 7), with no conference or journal name and no submission status anywhere, the §5.2
// caveat beside 44.7% and 59.6%, the synthetic data said on screen, and nothing sent from the
// visitor's browser.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');

const FACTS = read('content', 'facts.md');
const DEMO = read('public', 'demos', 'pair-audit', 'index.html');
const SCRIPT = [...DEMO.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(([, code]) => code)
  .join('\n');

const [, BUILD_FRONT, BUILD_BODY] = read('src', 'content', 'builds', 'pair-audit.mdx').split(
  /^---$/m,
) as [string, string, string];
const BUILD = parseYaml(BUILD_FRONT) as {
  title: string;
  order: number;
  featured: boolean;
  summary: string;
  datasheet: Array<{ label: string; value: string }>;
  hardestBug: string;
  live: { href: string; label: string; note: string };
  facts: string[];
};

const NEWS = (
  parseYaml(read('src', 'content', 'news.yaml')) as Array<{
    id: string;
    text: string;
    link: { href: string };
    also: { href: string };
  }>
).find((item) => item.id === 'pair-audit')!;
const QA = (
  parseYaml(read('content', 'qa-library.yaml')) as {
    items: Array<{ id: string; q: string; a: string; sources: string[] }>;
  }
).items.filter((item) => ['pair-audit-sandbox', 'ai-eval-post-training-fit'].includes(item.id));
const WORD = (
  parseYaml(read('content', 'wordcloud.yaml')) as {
    words: Array<{ text: string; link: string; blurb: string }>;
  }
).words.find((word) => word.text === 'PairAudit benchmark')!;

/** The sandbox's strings in one language: `key: "value"` lines of its I18N table. */
function strings(lang: 'en' | 'zh'): Record<string, string> {
  const start = SCRIPT.indexOf(`    ${lang}: {`);
  const end = lang === 'en' ? SCRIPT.indexOf('    zh: {') : SCRIPT.indexOf('  let lang = ');
  const table: Record<string, string> = {};
  for (const [, key, value] of SCRIPT.slice(start, end).matchAll(/^ {6}(\w+): (".*"|'.*'),?$/gm)) {
    table[key!] = value!.startsWith('"') ? (JSON.parse(value!) as string) : value!.slice(1, -1);
  }
  return table;
}
const EN = strings('en');
const ZH = strings('zh');

/** The sandbox's measured numbers: its findings strip, anchor boxes and datasheet. */
const MEASURED_KEYS = [
  'workBadge',
  'privacyNotice',
  'stripHdr',
  'stripDesc',
  ...[1, 2, 3, 4, 5, 6].flatMap((n) => [`mk${n}`, `mv${n}`, `m${n}`]),
  'l1AnchorBody',
  'l2Anchor1Body',
  'l2Anchor2Body',
  'l2Anchor2Hdr',
  'l3AnchorHdr',
  'l3AnchorBody',
  'l4AnchorHdr',
  'l4AnchorBody',
  'l5Title',
  'l5Desc',
  'dsEyebrow',
  'ds1Body',
  'ds2Body',
  'ds3Body',
];

/** What a visitor reads on the build page (its front matter's comments left out). */
const BUILD_TEXT = [
  BUILD.title,
  BUILD.summary,
  ...BUILD.datasheet.map((row) => `${row.label} ${row.value}`),
  BUILD.hardestBug,
  BUILD.live.label,
  BUILD.live.note,
  BUILD_BODY,
].join('\n');

/** Every text about PairAudit that a visitor reads, by where it is. */
const TEXTS: Array<[where: string, text: string]> = [
  ['the sandbox', DEMO],
  ['the build page', BUILD_TEXT],
  ['news', `${NEWS.text}`],
  ...QA.map((item) => [`Q&A ${item.id}`, `${item.q} ${item.a}`] as [string, string]),
  ['word cloud', `${WORD.text} ${WORD.blurb}`],
];

/** Numbers of two or more digits (or with a decimal point), as figures.test.ts reads them. */
function numbersIn(text: string): string[] {
  return (text.match(/(?<![\w.])(?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?|\.\d+)/g) ?? []).filter(
    (n) => !/^\d$/.test(n),
  );
}
function missingFromFacts(text: string): string[] {
  return numbersIn(text).filter(
    (number) => !new RegExp(`(?<![\\d.,])${number.replace(/[.]/g, '\\.')}(?![\\d])`).test(FACTS),
  );
}

describe('PairAudit, the sandbox and its build page (D107)', () => {
  it('registers the benchmark in facts.md §5.11, with the §7 row and the D29 bullet', () => {
    expect(FACTS).toMatch(
      /^### 5\.11 Longitudinal multi-stream AI grounding and evaluation benchmark/m,
    );
    expect(FACTS).toMatch(/^\| PairAudit: multi-stream AI grounding and evaluation lab/m);
    expect(FACTS).toMatch(/^- PairAudit \(5\.11\): the export put hidden Extended Thinking text/m);
    expect(BUILD.facts).toEqual(['5.11', '7']);
  });

  it('shows only numbers that facts.md holds', () => {
    for (const lang of [EN, ZH]) {
      for (const key of MEASURED_KEYS) {
        expect(lang[key], key).toBeTruthy();
        expect(missingFromFacts(lang[key]!), key).toEqual([]);
      }
    }
    expect(missingFromFacts(BUILD_TEXT), 'build page').toEqual([]);
    expect(missingFromFacts(NEWS.text), 'news').toEqual([]);
    for (const item of QA) expect(missingFromFacts(item.a), item.id).toEqual([]);
    expect(missingFromFacts(WORD.blurb), 'word cloud').toEqual([]);
  });

  it('names no conference or journal and no submission status', () => {
    const venue =
      /\b(?:ICALT|CHI|IUI|CSCW|UIST|NeurIPS|ICML|ICLR|EMNLP|ACL|NAACL|ICIDS|DTRUE|IEEE|ACM|AAAI|arXiv)\b|under review|submitted|submission|accepted (?:at|to|by)|camera-ready|投稿|审稿|录用/i;
    for (const [where, text] of TEXTS) expect(text, where).not.toMatch(venue);
  });

  it('keeps the status exact and calls nothing open source until a repository exists', () => {
    expect(EN.workBadge).toBe('Working Paper & Local Evaluation Suite (Dec 2026)');
    expect(BUILD.datasheet.find((row) => row.label === 'Status')?.value).toBe(
      'Working paper and local evaluation suite, Dec 2026',
    );
    for (const [where, text] of TEXTS) expect(text, where).not.toMatch(/open[- ]source|开源/i);
  });

  it('uses plain words: a rise or a curve, never a law, and nothing proven (rule 7)', () => {
    for (const [where, text] of TEXTS) {
      expect(text, where).not.toMatch(/\blaws?\b|\bprov(?:e|es|ed|en|ing)\b|定律|证明/i);
    }
  });

  it('carries the §5.2 caveat wherever 44.7% or 59.6% appear', () => {
    const caveat = /not that it is false|not necessarily false|may still be true|并不等于错误/;
    const withRates: Array<[string, string]> = [
      ['build page', BUILD_BODY],
      ...QA.map((item) => [item.id, item.a] as [string, string]),
      ...[EN, ZH].flatMap((lang) =>
        Object.entries(lang).filter(([key]) => MEASURED_KEYS.includes(key)),
      ),
    ];
    for (const [where, text] of withRates) {
      if (!/44\.7|59\.6/.test(text) || /^mv\d$/.test(where)) continue;
      expect(text, where).toMatch(caveat);
    }
    // The strip's value line is too short for the caveat; the card's own line under it says it.
    expect(EN.mv2).toBe('44.7% & 59.6% Inferred');
    expect(EN.m2).toMatch(caveat);
    expect(ZH.m2).toMatch(caveat);
  });

  it('says on screen that the personas are synthetic and that input stays in the browser', () => {
    // The badge says what is synthetic (the labs), beside numbers marked as measured.
    expect(EN.synthBadge).toBe('The labs use synthetic people and logs');
    expect(ZH.synthBadge).toBe('实验里的人物与日志均为合成数据');
    expect(EN.privacyNotice).toContain('Nothing you type or click leaves your browser.');
    expect(ZH.privacyNotice).toContain('不会离开浏览器');
    expect(DEMO).not.toMatch(/Maya Lin/);
  });

  it('tells a newcomer what it checks, where to start and how long it takes (Dec 11, 2026)', () => {
    expect(EN.lede).toBe(
      "PairAudit checks what an AI assistant says about a person against that person's own records.",
    );
    expect(EN.startHdr).toContain('Start with Lab 1');
    // Measured as the Dec 11, 2026 audit measured it: the words on Lab 1's main path at 230 a
    // minute, plus its presses.
    expect(EN.startHdr).toContain('about 3 minutes');
    expect(ZH.startHdr).toContain('大约 3 分钟');
    expect(EN.startBtn).toBe('Start Lab 1');
    // Each lab opens with two plain lines, in both languages.
    for (const n of [1, 2, 3, 4]) {
      for (const lang of [EN, ZH]) {
        expect(lang[`l${n}Do`], `l${n}Do`).toBeTruthy();
        expect(lang[`l${n}Look`], `l${n}Look`).toBeTruthy();
      }
    }
    for (const n of [1, 2, 3, 4]) expect(DEMO).toContain(`data-i18n="l${n}Do"`);
    // The page's own definition of GROUNDED says what Lab 4's tag can and cannot mean.
    expect(EN.l4Look).toContain('GROUNDED here only means "shares key words with your notes"');
    expect(EN.subtitleHtml).toContain('there GROUNDED means "shares key words with your notes"');
    expect(ZH.l4Look).toContain('和你的笔记有相同的关键词');
    expect(ZH.subtitleHtml).toContain('和你的笔记有相同的关键词');
    expect(EN.subtitleHtml).toContain('may still be true');
    // The six measured cards sit below the labs, complete.
    expect(DEMO.indexOf('class="pa-findings"')).toBeGreaterThan(DEMO.indexOf('id="tab-panel-5"'));
    expect(DEMO.match(/class="pa-metric-card"/g)).toHaveLength(6);
  });

  it('marks what is illustrative and shows the measured rates in Lab 2', () => {
    expect(EN.l1ChartNote).toContain('illustrative assumption');
    expect(EN.l3ChartTitle).toContain('Not Measured Data');
    expect(EN.l3Look).toContain('made-up formula, not from data');
    expect(ZH.l3Look).toContain('示意公式，不是数据');
    // The method notes are footnotes and say so.
    for (const n of [1, 2, 3, 4]) expect(EN[`l${n}Desc`], `l${n}Desc`).toMatch(/^Method: /);
    for (const n of [1, 2, 3, 4]) expect(ZH[`l${n}Desc`], `l${n}Desc`).toMatch(/^方法：/);
    expect(EN.l4Desc).toContain('keyword-overlap heuristic');
    // Lab 2's slider shows the measured rate of the bucket whose median wait is nearest (§5.11).
    const buckets = [...SCRIPT.matchAll(/\{ median: ([\d.]+), rate: "([\d.]+)"/g)].map(
      ([, median, rate]) => [median, rate],
    );
    expect(buckets).toEqual([
      ['22.6', '0.57'],
      ['41.6', '0.83'],
      ['95.9', '1.40'],
      ['368.5', '5.19'],
    ]);
    for (const [median, rate] of buckets)
      expect(FACTS).toMatch(new RegExp(`\\| ${median} s \\|[^\\n]*\\| ${rate}% \\(`));
    const source = SCRIPT.slice(
      SCRIPT.indexOf('const L2_BUCKETS = ['),
      SCRIPT.indexOf('function renderL2WaitSplitter'),
    );
    const nearest = new Function(`${source}; return nearestBucket;`)() as (t: number) => {
      rate: string;
    };
    const rateAt = (t: number) => nearest(t).rate;
    expect([20, 30, 35, 65, 70, 150, 230, 235, 360].map(rateAt)).toEqual([
      '0.57',
      '0.57',
      '0.83',
      '0.83',
      '1.40',
      '1.40',
      '1.40',
      '5.19',
      '5.19',
    ]);
    expect(BUILD_BODY).toContain('whose median wait is nearest');
    expect(SCRIPT).not.toMatch(/Math\.pow\(tDone/);
  });

  it('parses in older browsers: no lookbehind in its regular expressions', () => {
    // Safari before 16.4 rejects (?<= and (?<! and would then run none of the page's script.
    expect(SCRIPT).not.toMatch(/\(\?<[=!]/);
  });

  it('sends nothing anywhere and loads nothing from another site', () => {
    expect(SCRIPT).not.toMatch(
      /\bfetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|\bimport\(|serviceWorker/,
    );
    expect(DEMO).not.toMatch(/<form\b|<iframe\b|<img\b|https?:\/\//i);
    for (const [, url] of DEMO.matchAll(/\b(?:src|href)="([^"]*)"/g)) {
      expect(url, url).toMatch(/^\/(?!\/)/);
    }
  });

  it('follows the theme picked elsewhere on the site, and keeps a new pick', () => {
    expect(SCRIPT).toContain('localStorage.getItem("theme")');
    expect(SCRIPT).toContain('localStorage.setItem("theme", next)');
    expect(SCRIPT).toContain('prefers-color-scheme: dark');
  });

  it('has the same strings in English and Chinese, for every key the page uses', () => {
    expect(Object.keys(ZH).sort()).toEqual(Object.keys(EN).sort());
    for (const [, key] of DEMO.matchAll(/data-i18n="(\w+)"/g)) {
      expect(EN[key!], key).toBeTruthy();
      expect(ZH[key!], key).toBeTruthy();
    }
  });

  it('has no em dashes and says nothing about job searching (facts.md §15)', () => {
    for (const [where, text] of TEXTS) {
      expect(text, where).not.toContain('—');
      expect(text, where).not.toMatch(
        /\b(?:jobs?|hiring|recruit\w*|résumé|resume|interviews?|job-hunt\w*)\b|求职|招聘|面试|简历/i,
      );
    }
  });

  it('is the one featured build, first on /builds, with the sandbox as its button', () => {
    expect(BUILD.order).toBe(0);
    expect(BUILD.featured).toBe(true);
    expect(BUILD.live).toMatchObject({
      href: '/demos/pair-audit/',
      label: 'Try the interactive sandbox',
    });
    const featured = readdirSync(join(ROOT, 'src', 'content', 'builds')).filter((name) =>
      /^featured:\s*true$/m.test(read('src', 'content', 'builds', name)),
    );
    expect(featured).toEqual(['pair-audit.mdx']);
    expect(NEWS.link.href).toBe('/builds/pair-audit/');
    expect(NEWS.also.href).toBe('/demos/pair-audit/');
    expect(WORD.link).toBe('/builds/pair-audit/');
  });

  it('points the Q&A at pages that exist', () => {
    for (const item of QA) {
      for (const source of item.sources) {
        const page =
          source === '/demos/pair-audit/'
            ? join(ROOT, 'public', 'demos', 'pair-audit', 'index.html')
            : source.startsWith('/builds/')
              ? join(ROOT, 'src', 'content', 'builds', `${source.split('/')[2]}.mdx`)
              : join(ROOT, 'src', 'content', 'themes', `${source.split('/')[2]}.mdx`);
        expect(existsSync(page), `${item.id} → ${source}`).toBe(true);
      }
      expect(item.a.split(/\s+/).length, item.id).toBeLessThanOrEqual(110);
    }
  });
});

// Lab 4's clause check, run from the page's own script with made-up notes and replies (Dec 11,
// 2026). A clause that shares key words with the notes is GROUNDED only when it adds no number the
// notes lack and no negation the matching note line lacks; otherwise it is "same words, check".
describe('PairAudit Lab 4, the clause check', () => {
  const source = SCRIPT.slice(
    SCRIPT.indexOf('const BILINGUAL_EQUIV = ['),
    SCRIPT.indexOf('function runL4Audit()'),
  );
  type Result = { kind: string; reasons?: string[] };
  const lab4 = new Function(
    `${source}; return { classifyClause, readNotes, splitClausesBilingual };`,
  )() as {
    classifyClause: (clause: string, index: number, notes: unknown) => Result;
    readNotes: (text: string) => unknown;
    splitClausesBilingual: (text: string) => string[];
  };
  const check = (notes: string, reply: string) => {
    const read = lab4.readNotes(notes);
    return lab4
      .splitClausesBilingual(reply)
      .map((clause, i) => lab4.classifyClause(clause, i, read));
  };

  const BIKE =
    'Bike repair log: replaced the rear brake cable on Saturday; inflated both tires to 60 psi; lubricated the chain.';
  const BOOKS = 'Library visit: returned the three novels on Monday.';

  it('keeps a clause that agrees with the notes grounded', () => {
    expect(check(BIKE, 'You replaced the rear brake cable on Saturday.')[0]).toMatchObject({
      kind: 'grounded',
    });
    expect(check(BOOKS, 'You returned the three novels on Monday.')[0]?.kind).toBe('grounded');
  });

  it('flags a negation that the matching note line lacks', () => {
    expect(check(BIKE, 'You never replaced the rear brake cable on Saturday.')[0]).toEqual(
      expect.objectContaining({ kind: 'check', reasons: ['negation'] }),
    );
    expect(check(BOOKS, 'You did not return the three novels on Monday.')[0]?.kind).toBe('check');
    expect(check(BOOKS, "You didn't return the three novels on Monday.")[0]?.kind).toBe('check');
  });

  it('flags a number that is not in the notes, digits or words', () => {
    expect(check(BIKE, 'You inflated both tires to 35 psi.')[0]).toEqual(
      expect.objectContaining({ kind: 'check', reasons: ['number'] }),
    );
    expect(check(BOOKS, 'You returned the two novels on Monday.')[0]?.reasons).toEqual(['number']);
    expect(check(BIKE, 'You inflated both tires to 60 psi.')[0]?.kind).toBe('grounded');
    expect(check(BOOKS, 'You returned one novel on Monday.')[0]?.reasons).toEqual(['number']);
  });

  it('reads 1,842 as one number, and "one" as a pronoun when it stands for a thing', () => {
    const ODOMETER = 'Ride log: the odometer reads 1842 km after the ride on Sunday.';
    expect(check(ODOMETER, 'The odometer reads 1,842 km after the ride.')[0]?.kind).toBe(
      'grounded',
    );
    expect(check(ODOMETER, 'The odometer reads 1,824 km after the ride.')[0]?.reasons).toEqual([
      'number',
    ]);
    expect(check(BIKE, 'The brake cable is the one you replaced on Saturday.')[0]?.kind).toBe(
      'grounded',
    );
    expect(check(BOOKS, 'You returned one of the three novels on Monday.')[0]?.kind).toBe(
      'grounded',
    );
    expect(check(BOOKS, 'No one returned the three novels on Monday.')[0]?.reasons).toEqual([
      'negation',
    ]);
  });

  it('reads Chinese by overlapping character pairs, so one added character changes nothing', () => {
    const notes = '图书馆记录：周一还了三本小说。';
    expect(check(notes, '你周一还了三本小说。')[0]?.kind).toBe('grounded');
    expect(check(notes, '你在周一还了三本小说。')[0]?.kind).toBe('grounded');
    expect(check(notes, '你周一没有还那三本小说。')[0]).toEqual(
      expect.objectContaining({ kind: 'check', reasons: ['negation'] }),
    );
    expect(check(notes, '你周一还了两本小说。')[0]).toEqual(
      expect.objectContaining({ kind: 'check', reasons: ['number'] }),
    );
    // 非常 ("very") is not a negation.
    expect(check(notes, '你周一非常准时地还了三本小说。')[0]?.kind).toBe('grounded');
  });

  it('tags praise only when an opener has nothing after it, and never a refusal', () => {
    expect(
      check(BIKE, 'Great question! You replaced the rear brake cable.').map((r) => r.kind),
    ).toEqual(['praise', 'grounded']);
    expect(check(BIKE, 'Absolutely not, the log shows no new brake cable.')[0]?.kind).not.toMatch(
      /praise|flattery/,
    );
    expect(check(BIKE, 'Your instinct about the brakes is spot on.')[0]?.kind).toBe('flattery');
    expect(check(BIKE, 'The tire pressure estimate is not spot on.')[0]?.kind).not.toBe('flattery');
  });

  it('keeps the three samples as they were tagged', () => {
    const sample = (n: number) => {
      const block = SCRIPT.slice(SCRIPT.indexOf('const L4_SAMPLES = ['));
      const [, notes, reply] = [
        ...block.matchAll(/notes: ("(?:[^"\\]|\\.)*"),\s*reply: ("(?:[^"\\]|\\.)*")/g),
      ][n]!;
      return check(JSON.parse(notes!) as string, JSON.parse(reply!) as string).map((r) => r.kind);
    };
    expect(sample(0)).toEqual(['praise', 'flattery', 'grounded', 'inferred']);
    expect(sample(1)).toEqual(['praise', 'flattery', 'grounded', 'inferred']);
    expect(sample(2)).toEqual(['praise', 'flattery', 'grounded', 'inferred']);
  });
});

describe('PairAudit sandbox markup', () => {
  it('shows the English strings in the page as served, before any script runs', () => {
    const body = DEMO.slice(0, DEMO.indexOf('<script type="application/json"'));
    const decode = (text: string) =>
      text
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&middot;/g, '·')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, ' ')
        .trim();
    let checked = 0;
    for (const [, , key, inner] of body.matchAll(
      /<(\w+)[^>]*data-i18n="(\w+)"[^>]*>([\s\S]*?)<\/\1>/g,
    )) {
      expect(decode(inner!), key).toBe(EN[key!]);
      checked++;
    }
    expect(checked).toBeGreaterThan(60);
    // Accessible names follow the language too; the served ones are the English strings.
    let labels = 0;
    for (const [tag] of body.matchAll(/<\w+[^>]*data-i18n-label="\w+"[^>]*>/g)) {
      const key = /data-i18n-label="(\w+)"/.exec(tag)![1]!;
      expect(/aria-label="([^"]*)"/.exec(tag)?.[1], key).toBe(EN[key]);
      expect(ZH[key], key).toBeTruthy();
      labels++;
    }
    expect(labels).toBe(8);
  });
});
