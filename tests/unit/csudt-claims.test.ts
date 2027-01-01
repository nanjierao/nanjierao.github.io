// The CS-UDT prototype as the DTRUE 2026 extended abstract states it (D86), and its live demo as
// Jimmy confirmed it on Nov 29, 2026 (D87). Jimmy's own copy of the abstract (Nov 29, 2026, p. 1)
// gives the replay's counts with the conditions they come with, and facts.md §5.3 quotes it. It
// also says that the demo substitutes keyword rules for the LLM step; for the live demo at DTRUE
// 2026, Jimmy's word holds instead: a server sent each report and post to Claude, with keyword
// rules as a fallback, and the copy on this site uses keyword rules only. Jatin Verma built and
// ran that server, its Claude parser included (Jimmy, Jan 1, 2027; D123). Every page that
// describes the prototype's LLM step says so in the same two sentences, word for word; no page
// gives counts "at the storm's peak" or an official-only sensor in the rule, and the replay's
// numbers come with their conditions and with the abstract's sentence on what a confirmation
// means, each number found in facts.md §5.3. Where the site says how the channels meet, it says
// they "line up" (Jimmy's word, Dec 17, 2026), never "agree": the rule confirms whatever their
// content. A sentence quoted from the abstract keeps the abstract's words. The files Jimmy sent stay out of the repository (facts.md §6, D78), and
// so do the address of the talk's version of the demo and the other details of how it is run.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { FINDINGS, THREADS } from '../../src/data/ambience.ts';
import { CSUDT_REPLAY } from '../../src/data/figures.ts';
import { SCENES } from '../../src/data/sketch-scenes.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');
/** Folders that are not the repository's own text: installed, built, cached or generated. */
const SKIP = new Set([
  'node_modules',
  'dist',
  '.git',
  '.astro',
  '.cache',
  'generated',
  'test-results',
  'playwright-report',
]);
const TEXT = /^\.(?:astro|[cm]?[jt]sx?|mdx?|ya?ml|json|html?|css|svg|txt|toml)$/;
/** The repository's text files under a folder, as paths from the root. */
const textFiles = (dir: string): string[] =>
  readdirSync(join(ROOT, dir)).flatMap((name) => {
    if (SKIP.has(name) || name === 'package-lock.json') return [];
    const path = join(dir, name);
    if (statSync(join(ROOT, path)).isDirectory()) return textFiles(path);
    return TEXT.test(extname(name)) ? [path] : [];
  });
const FACTS = read('content', 'facts.md').replace(/\*\*/g, '');
/** facts.md on one line. */
const FACTS_LINE = FACTS.replace(/\s+/g, ' ');
/** One section of facts.md, from its heading to the next heading, on one line, without italics. */
const section = (heading: string) => {
  const start = FACTS.indexOf(`\n${heading}`);
  if (start < 0) throw new Error(`facts.md has no section "${heading}"`);
  return FACTS.slice(start, FACTS.indexOf('\n#', start + 1))
    .replace(/\*/g, '')
    .replace(/\s+/g, ' ');
};
const CIVIC = section('### 5.3 ');

/** The abstract's own words (the copy Jimmy sent on Nov 29, 2026, p. 1), straight apostrophes. */
const ABSTRACT = {
  llm: 'a large language model (LLM) step that parses citizen reports and social posts into structured hazard events (the demo substitutes keyword rules for the LLM)',
  rule: 'An event is confirmed only when a sensor anomaly, a citizen report, and a social post co-occur in the same ~2.8 km grid cell within ±4 h of one of them, whatever their content.',
  quest:
    'When only two are present, the design sends nearby residents a one-tap quest naming the missing evidence',
  fixed: 'demo quests are fixed',
  effort:
    'Keystroke-level modeling [12] estimates ~15 s per photo report (location set once) and ~3 s per quest answer.',
  replay:
    "In a synthetic 30-hour replay set during Hurricane Irma's St. Johns River flooding [11], simulated phone barometers in 14 neighborhoods gave four confirmed cells and three open quests by hour 19; official stations alone, as in a zero-install deployment, gave one.",
  meaning:
    'With a citywide simulated pressure drop, confirmations mark where reports and posts coincided: mechanism behavior, not detection performance.',
};

/**
 * What the site says of the prototype's LLM step, word for word wherever it describes it (Jimmy,
 * Nov 29, 2026, and Jan 1, 2027 for who built the server; facts.md §5.3, D87, D123).
 */
const LIVE_DEMO =
  'For the live demo at DTRUE 2026, co-author Jatin Verma built and ran a server that sent each report and post to an LLM (Claude) to parse into a hazard event, with keyword rules as a fallback. The copy on this site has no server and uses keyword rules only.';
/** How the talk's version is hosted, in the words of facts.md §5.3 and the build page (D87). */
const HOSTING =
  "Jatin Verma built and deployed the live demo's server, which runs on Cloudflare Workers with a D1 database. It stores no exact coordinates, strips photo metadata before storing a photo, and keeps device ids only as hashes.";
/** D86's design-only reading of the LLM step, which D87 replaced on every page. */
const D86_READING =
  /In the design, an LLM|demo substitutes keyword rules|keyword rules stand in for the LLM|in this demo, keyword rules do/i;
/**
 * What the demo page says of its own labels after the two sentences (facts.md §5.3). Until
 * Dec 11, 2026 (D87) it said "Where its labels say “LLM”, keyword rules do the parsing."; then
 * Jimmy had the labels fixed ("改掉对不上的说明"), and they name the rule and the word.
 */
const LABELS = 'Its labels name the keyword rule and the word that matched.';
/** A datasheet line has no full stop at its end. */
const line = (sentences: string) => sentences.replace(/\.$/, '');

/** Every string in a value, however deeply nested. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

function frontMatter(...parts: string[]): { data: Record<string, unknown>; body: string } {
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(read(...parts))!;
  return { data: parseYaml(match[1]!) as Record<string, unknown>, body: match[2]! };
}

const build = frontMatter('src', 'content', 'builds', 'cs-udt.md');
/** The build page's datasheet, by label. */
const datasheet: Record<string, string> = Object.fromEntries(
  (build.data.datasheet as Array<{ label: string; value: string }>).map((row) => [
    row.label,
    row.value,
  ]),
);
const theme = frontMatter('src', 'content', 'themes', 'civic-digital-twins.mdx');
/** The civic page's replay figure: its title and its note. */
const replayFigure = /<Figure\s+title="([^"]+)"\s+note="([^"]+)"\s*>\s*<ReplayTimeline \/>/.exec(
  theme.body,
);
const answers = Object.fromEntries(
  (
    parseYaml(read('content', 'qa-library.yaml')) as { items: Array<{ id: string; a: string }> }
  ).items.map((item) => [item.id, item.a]),
);
const city = SCENES.find((scene) => scene.id === 'city')!;
/** The background card's findings from the replay. */
const cards = FINDINGS.filter((f) => f.work === 'dtrue-2026-csudt-framework');

/** The replay's counts by hour 19, in the words of facts.md §5.3 and the abstract. */
const { hours, neighborhoods, firstConfirmation, byHour } = CSUDT_REPLAY;
const COUNTS = `${byHour.confirmedCells} confirmed cells and ${byHour.openQuests} open quests`;
const STATIONS_ALONE = `official stations alone, as in a zero-install deployment, gave ${byHour.stationsAlone}`;

/** What each page that describes the prototype says, as one text. */
const PAGES: Record<string, string> = {
  '/builds/cs-udt/': [
    build.data.summary,
    ...strings(build.data.datasheet),
    ...strings(build.data.tags),
    // The page's opening (content rule 7), shown before its demo.
    ...strings(build.data.story),
    build.body,
  ].join(' '),
  '/research/civic-digital-twins/': `${theme.data.summary} ${theme.body.replace(/^import .*$/gm, '')}`,
  '/demos/csudt/': read('src', 'pages', 'demos', 'csudt', 'index.astro'),
  'the city scene': strings(city).join(' '),
  'the background card': [
    ...cards.flatMap((f) => [f.short, f.text, f.note ?? '']),
    THREADS.find((t) => t.term === 'social media posts')!.line!,
  ].join(' '),
  'the Q&A answer on the digital twin': answers['digital-twin']!,
  'the Q&A answer on the talk': answers['talk-dtrue']!,
};

/** Sentences, split at a full stop or semicolon that is not a decimal point. */
const sentencesOf = (text: string) => text.replace(/\s+/g, ' ').split(/(?<=[.;])\s+(?=\S)/);
/** Numbers as written: "10.8", "2.8", "19" (a lone digit is a count of things). */
const numbersIn = (text: string) =>
  (text.match(/(?<![\w.])(?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?|\.\d+)/g) ?? []).filter(
    (n) => !/^\d$/.test(n),
  );

describe('the CS-UDT prototype as the DTRUE 2026 extended abstract states it (D86)', () => {
  it('quotes the abstract word for word in facts.md §5.3, with the copy and its page', () => {
    // The session quoted it; Jimmy has not said "OK to quote" (the dissertation's takeaways are
    // the only words he has, in §5.1).
    expect(CIVIC).toContain(
      "The extended abstract's own words (the copy Jimmy sent on Nov 29, 2026, p. 1; quoted for D86, Jimmy reviews; [11] and [12] in them are the abstract's own reference numbers, not §6's)",
    );
    expect(CIVIC).not.toContain('OK to quote');
    expect(CIVIC).toContain(`"${ABSTRACT.llm}"`);
    expect(CIVIC).toContain(`"${ABSTRACT.rule}"`);
    expect(CIVIC).toContain(`"${ABSTRACT.quest}"`);
    expect(CIVIC).toContain(`("${ABSTRACT.fixed}")`);
    expect(CIVIC).toContain(`"${ABSTRACT.effort}"`);
    expect(CIVIC).toContain(`"${ABSTRACT.replay} ${ABSTRACT.meaning}"`);
    // The slides mark the LLM parser planned, with the twin update.
    expect(CIVIC).toMatch(
      /The talk slides \(the copy Jimmy sent on Nov 29, 2026\) mark the LLM parser, with "the demo substitutes keyword rules", and "Confirmed events update the twin" as "planned" \(pp\. 17 and 31\)/,
    );
    // The 10.8 hours stays, with what the slides' chart shows of it.
    expect(CIVIC).toContain(
      "the talk slides' chart agrees with it (p. 22: read off the chart, the phone-barometer run's first confirmed cell comes at about 10.8 hours",
    );
  });

  it('keeps the old claims in facts.md only as the record of what it said before', () => {
    expect(FACTS_LINE).not.toContain('LLM pipeline parsing');
    expect(FACTS_LINE).not.toMatch(/official sensor anomaly/i);
    const before = sentencesOf(FACTS).filter((s) =>
      /storm's peak|at the peak|"LLM pipeline"/.test(s),
    );
    expect(before.length).toBeGreaterThanOrEqual(2);
    for (const sentence of before) expect(sentence).toMatch(/^Until Nov 29, 2026 /);
  });

  for (const [page, text] of Object.entries(PAGES)) {
    it(`says what is built and what the replay shows on ${page}`, () => {
      const plainText = text.replace(/’/g, "'").replace(/\s+/g, ' ');
      expect(plainText).not.toMatch(/parsed by an LLM|LLM-parsed/i);
      expect(plainText).not.toMatch(/storm's peak|at the peak/i);
      expect(plainText).not.toMatch(/official sensor/i);
      // D86's reading of the LLM step is gone from the pages (D87).
      expect(plainText, page).not.toMatch(D86_READING);
      // A page with an LLM parse, or an LLM pipeline, says what the live demo did and what the
      // copy on this site does, in the two sentences word for word (facts.md §5.3, D87).
      const parsing = sentencesOf(plainText).filter((s) => /\bLLM\b/.test(s) && /\bpars/i.test(s));
      if (parsing.length > 0 || /LLM pipeline/i.test(plainText))
        expect(plainText, page).toContain(line(LIVE_DEMO));
      // The replay's numbers come with their conditions, and with the abstract's sentence on
      // what a confirmation means: the first confirmed cell is not a flood (facts.md §5.3). A
      // datasheet line has no full stop at its end.
      const meaning = ABSTRACT.meaning.replace(/\.$/, '');
      if (/10\.8/.test(plainText)) {
        expect(plainText, page).toMatch(/phone barometers/);
        expect(plainText, page).toContain(meaning);
      }
      if (/four confirmed cells/.test(plainText)) {
        expect(plainText, page).toMatch(/by hour 19/i);
        expect(plainText, page).toMatch(/phone barometers in 14 neighborhoods/);
        expect(plainText, page).toContain(
          'official stations alone, as in a zero-install deployment',
        );
        expect(plainText, page).toContain(meaning);
      }
    });
  }

  it('gives each card from the replay, shown alone, the abstract’s sentence on what it means', () => {
    expect(cards.map((f) => f.short)).toEqual([
      'When three channels lined up',
      'By hour 19 of the replay',
    ]);
    for (const f of cards) expect(`${f.text} ${f.note ?? ''}`, f.short).toContain(ABSTRACT.meaning);
  });

  it('says the channels "line up", never "agree" (Jimmy, Dec 17, 2026)', () => {
    // The abstract's rule confirms "whatever their content", so the site never says the channels
    // agree; Jimmy chose "line up" on Dec 17, 2026 for the copy, the figures and the scene's
    // labels. Its replay sentence ("mark where reports and posts coincided") is quoted as it is.
    const rewritten: Record<string, string> = {
      'the city scene’s steps': city.steps.map((s) => s.line).join(' '),
      'the city scene’s verdicts':
        city.task.kind === 'toggle' ? city.task.verdicts.map((v) => v.text).join(' ') : '',
      'the city scene’s summary': city.summary.builds,
      'the Flow figure': read('src', 'content', 'themes', 'civic-digital-twins.mdx'),
      'the hand story': read('content', 'hand-stories.yaml'),
      'the keyword blurb': read('content', 'wordcloud.yaml'),
      'the Verification line': datasheet.Verification!,
      'the Engagement line': datasheet.Engagement!,
      'the Replay line': datasheet.Replay!,
      'the replay figure’s note': replayFigure![2]!,
      'the city scene’s results': city.results.map((r) => `${r.big ?? ''} ${r.text}`).join(' '),
      'the replay cards': cards.map((f) => `${f.short} ${f.text} ${f.note ?? ''}`).join(' '),
      'the Q&A answer on the digital twin': answers['digital-twin']!,
    };
    for (const [where, text] of Object.entries(rewritten))
      expect(text, where).not.toMatch(/\bagree/i);
    expect(city.results[0]!.text).toContain('three channels first lined up in one cell');
    expect(city.steps.map((s) => s.line)).toContain(
      'When all three channels line up in one cell, the event is confirmed.',
    );
    expect(answers['digital-twin']).toContain(
      "a sensor anomaly, a resident's report, and a social post line up in the same map cell",
    );
    expect(CIVIC).toContain(
      "when only two are present, nearby residents get a one-tap verification quest (the demo's quests are fixed: set in advance)",
    );
    expect(CIVIC).not.toMatch(/; when two agree, nearby residents/);
  });

  it('shows only numbers that facts.md §5.3 gives the prototype', () => {
    for (const page of [
      '/builds/cs-udt/',
      '/research/civic-digital-twins/',
      'the city scene',
      'the background card',
    ])
      for (const number of numbersIn(PAGES[page]!))
        expect(
          new RegExp(`(?<![\\d.,])${number.replace(/[.]/g, '\\.')}(?![\\d])`).test(CIVIC),
          `"${number}" on ${page} is not in facts.md §5.3`,
        ).toBe(true);
    // The figure's data, as §5.3 gives them.
    expect(CIVIC).toContain(
      `with simulated phone barometers in ${neighborhoods} neighborhoods: first three-channel confirmation ${firstConfirmation.display} hours into a ${hours}-hour replay`,
    );
    expect(CIVIC).toContain(`by hour ${byHour.hour}, ${COUNTS}; ${STATIONS_ALONE}.`);
  });

  it('gives the replay figure on the civic page its counts and conditions, word for word', () => {
    expect(replayFigure, 'the replay figure').not.toBeNull();
    const [, title, note] = replayFigure!;
    expect(title).toBe('Simulated replay modeled on Hurricane Irma (Sep 10–12, 2017)');
    expect(CIVIC).toContain(title);
    expect(note).toBe(
      `The first confirmation is from the run with simulated phone barometers in ${neighborhoods} neighborhoods, which gave ${COUNTS} by hour ${byHour.hour}; ${STATIONS_ALONE}. ${ABSTRACT.meaning} The replay is simulated and all community content is synthetic.`,
    );
  });

  it('gives the build page the abstract’s rule and the replay word for word', () => {
    expect(datasheet.Verification).toBe(
      'Three-channel convergence rule: a sensor anomaly, a citizen report and a social post in the same ~2.8 km grid cell, within ±4 h of one of them, whatever their content',
    );
    // "Fixed" in the abstract's sense, set in advance (not "repaired").
    expect(datasheet.Engagement).toBe(
      'When only two channels line up, nearby residents get a one-tap verification quest; in the demo, the quests are set in advance',
    );
    expect(CIVIC).toContain(`("${ABSTRACT.fixed}")`);
    expect(datasheet.Replay).toBe(
      `Simulated ${hours}-hour replay modeled on Hurricane Irma (Sep 10–12, 2017): with simulated phone barometers in ${neighborhoods} neighborhoods, the first three-channel confirmation came ${firstConfirmation.display} hours in, and by hour ${byHour.hour} there were ${COUNTS}; ${STATIONS_ALONE}. ${ABSTRACT.meaning.replace(/\.$/, '')}`,
    );
  });
});

describe('the live demo at DTRUE 2026 as Jimmy confirmed it on Nov 29, 2026 (D87)', () => {
  it('records his words, what the site says, and what the abstract and the slides say', () => {
    expect(CIVIC).toContain(
      'The live demo\'s LLM step (D87). Jimmy, Nov 29, 2026: "我们线下演示确实是claude 后台解析" (in plain English: our in-person demo at DTRUE did parse the reports with Claude on the backend).',
    );
    expect(CIVIC).toContain(`The site says it in these words: "${LIVE_DEMO}"`);
    expect(CIVIC).toContain(
      'The copy on this site is the two demo files in `public/demos/csudt/` (below): no server, keyword rules only.',
    );
    // The abstract's own words stay, attributed; the slides mark the parser "planned"; for the
    // live demo the site follows Jimmy.
    expect(CIVIC).toContain(
      `"${ABSTRACT.llm}". For the live demo at DTRUE 2026, Jimmy's word of Nov 29, 2026 above holds instead (D87).`,
    );
    expect(CIVIC).toContain(
      'the talk slides (pp. 17 and 31, which mark the parser "planned") say otherwise; for the live demo, the site follows Jimmy\'s confirmation of Nov 29, 2026.',
    );
    // The prototype line no longer calls the LLM step the design's only.
    expect(CIVIC).toContain(
      'zero-install browser client; an LLM step that parses citizen reports and social posts into hazard events',
    );
    expect(CIVIC).not.toContain('so the LLM step is designed, not built');
  });

  it('records where the talk pointed, and the hosting, without an address', () => {
    expect(CIVIC).toContain(
      "the demo address the talk slides print on pp. 19 and 28 and their two QR codes open a build of the demo that Jatin Verma runs on Cloudflare, the talk's version, not /demos/csudt/. This file does not record its address.",
    );
    expect(CIVIC).toContain(`in the words the site uses: "${HOSTING}"`);
    expect(section('## 6. ')).toContain(
      "Answered on Nov 29, 2026 (D87): the demo address on pp. 19 and 28 and the two QR codes open the talk's version of the demo, a build that Jatin Verma runs on Cloudflare (§5.3), not this site's copy; this file does not record the address.",
    );
    expect(section('## 6. ')).not.toContain('an outside demo address on pp. 19 and 28');
  });

  it('keeps the LociVision line a question for Jimmy, off the CS-UDT pages (D92)', () => {
    // LociVision has its own build page since D92; whether CS-UDT's pages say that its hosting
    // follows LociVision's approach is still Jimmy's call (the CS-UDT handoff, item 4).
    expect(CIVIC).toContain(
      '`TODO(jimmy)` (an option, not on the site; nothing changes until you say so): whether the CS-UDT page should say that its hosting follows your LociVision approach. LociVision itself is on the site since D92 (§7).',
    );
    for (const file of [
      'src/content/builds/cs-udt.md',
      'src/content/themes/civic-digital-twins.mdx',
      'src/pages/demos/csudt/index.astro',
    ]) {
      expect(read(file), file).not.toMatch(/LociVision/i);
    }
  });

  it('gives the build page the two sentences, the Hosting line, and the AI mark again (D61)', () => {
    expect(datasheet.Pipeline).toBe(line(LIVE_DEMO));
    expect(datasheet.Hosting!.replace(/’/g, "'")).toBe(line(HOSTING));
    // The matrix on /builds answers "what has he built with X?": the live demo parsed with an LLM.
    expect(build.data.areas).toEqual(['ai', 'web']);
    // The tag would read as his own pipeline; the parser is Jatin Verma's (D123).
    expect(build.data.tags).not.toContain('LLM pipeline');
    expect(read('src', 'content', 'builds', 'cs-udt.md')).not.toContain('No AI mark');
  });

  it('says on the demo page what the live demo did, and where the talk pointed', () => {
    const source = read('src', 'pages', 'demos', 'csudt', 'index.astro');
    const about = /<p class="about" id="about-copy">([\s\S]*?)<\/p>/
      .exec(source)![1]!
      .replace(/\s+/g, ' ')
      .trim();
    // The two sentences, then the note on the copy's own labels (since Dec 11, 2026).
    expect(about.endsWith(` ${LIVE_DEMO} ${LABELS}`), about).toBe(true);
    expect(CIVIC).toContain(`/demos/csudt/ says after the two sentences: "${LABELS}"`);
    // The comment records the QR target without its address, and the question is closed.
    const comment = source.slice(0, source.indexOf('import '));
    expect(comment.replace(/\s*\/\/\s*/g, ' ')).toContain(
      "The talk slides' QR codes open the talk's version instead, a build of the demo that Jatin Verma runs on Cloudflare (Jimmy, Nov 29, 2026; facts.md §5.3, §6; D87). Its address stays out of the repository.",
    );
    expect(source).not.toMatch(/TODO\(jimmy\)/);
    for (const url of source.match(/https?:\/\/[^\s,)]+/g) ?? [])
      expect(url).toMatch(/^https:\/\/nanjierao\.github\.io\//);
    // facts.md records the labels as they were and Jimmy's word that changed them.
    expect(CIVIC).toContain('Until Dec 11, 2026 their labels called the keyword parse "LLM"');
    expect(CIVIC).toContain(
      'Jimmy, Dec 11, 2026, after reading an audit of the demos: "改掉对不上的说明" (fix the descriptions that don\'t match).',
    );
    // In facts.md, "live demo" is the talk's version only; the files here are the site's copy.
    expect(CIVIC).toContain(
      "Demo files of the copy on this site (not the live demo at DTRUE 2026, which is the talk's version, above): `public/demos/csudt/csudt_dashboard.html`",
    );
    expect(FACTS_LINE).not.toMatch(/Live demo files|\(live demo\)/);
    expect(FACTS_LINE).toContain(
      "| CS-UDT flood digital twin (demo files on this site; the talk's version: 5.3) | 2026 |",
    );
  });

  it('gives the Q&A answer on the talk the two sentences', () => {
    expect(answers['talk-dtrue']).toContain(
      "A version of the talk's flood demo runs on this site.",
    );
    expect(answers['talk-dtrue']!.replace(/\s+/g, ' ')).toContain(LIVE_DEMO);
    expect(answers['talk-dtrue']).not.toMatch(/from the talk is live/);
    // The answer on his LLM work does not count the flood twin among his own examples: the live
    // demo's Claude parser is Jatin Verma's (Jimmy, Jan 1, 2027; facts.md §5.3, D123).
    expect(answers['llm-skills']).not.toMatch(/flood/i);
  });

  it('says who built what: the server and its parser are Jatin Verma’s (D123)', () => {
    expect(CIVIC).toContain(
      'Who built what (Jimmy, Jan 1, 2027; D123). Jimmy led the three-tier Sense–Engage–Govern design framework, the three-channel convergence rule, the static browser simulation',
    );
    expect(CIVIC).toMatch(
      /Jatin Verma owned, built and deployed the whole server side of the live DTRUE 2026 demo: the Cloudflare Workers backend with its D1 database, and the Claude parser/,
    );
    // He built the server side, not the whole of the talk's version: the pages in the browser are
    // the simulation Jimmy led.
    expect(CIVIC).not.toMatch(/Jatin Verma built and deployed the talk's version/);
    // No page tells of the live demo's server, or of Claude reading the reports, without saying in
    // the same sentence that he built it (or runs it: the demo page's own comment).
    for (const [page, text] of Object.entries(PAGES))
      for (const sentence of sentencesOf(text.replace(/’/g, "'")))
        if (
          /\bClaude\b|Cloudflare|\ba server that\b/.test(sentence) &&
          !/^\s*(?:#|\/\/)/.test(sentence)
        )
          expect(sentence, page).toMatch(/Jatin Verma (?:\/\/ )?(?:built|runs)/);
    expect(datasheet.Role).toBe(
      'Led the work on the design framework, the three-channel rule and the browser simulation',
    );
    // On the capability map the flood twin stands for his browser code alone.
    const map = JSON.parse(read('src', 'data', 'capabilityMatrix.json')) as {
      evidence: Array<{ id: string; more: string[]; skills: Record<string, string> }>;
    };
    const twin = map.evidence.find((piece) => piece.id === 'dtrue-2026-flood-twin')!;
    for (const sentence of strings(twin).flatMap(sentencesOf))
      if (/\bClaude\b|\bLLM\b|Cloudflare|\bserver\b/.test(sentence))
        expect(sentence).toMatch(/^Jatin Verma built/);
    expect(Object.keys(twin.skills)).toEqual(['ts-react-astro']);
    expect(twin.more.join(' ')).toContain(
      'Jatin Verma built and ran the conference version’s server, including the step where Claude read each report and post',
    );
  });
});

describe('the files Jimmy sent on Nov 29, 2026 (facts.md §6, D86)', () => {
  const papers = section('## 6. ');

  it('records each file in facts.md §6, with what it waits on', () => {
    expect(papers).not.toContain('Still to come from Jimmy');
    expect(papers).toContain(
      'Jimmy sent the last three on Nov 29, 2026, [2], [6] and [10], with the slides of his DTRUE 2026 talk (D86). None is hosted yet',
    );
    for (const what of ['[6]', '[10]', 'slides'])
      expect(papers).toContain(`\`TODO(jimmy)\` ${what}:`);
    // The paper's own precision, which Jimmy chose for every page on Dec 17, 2026.
    expect(papers).toContain(
      'Table I (p. 3) prints precision 70.0% vs. 56.0% (SD 18.7 and 18.4). Jimmy',
    );
    expect(papers).toContain('chose these on Dec 17, 2026 for facts.md and every page (§5.1)');
    expect(papers).toContain('cites [2] as pp. 59–63');
    expect(papers).toContain(
      'LNCS 12770, Virtual, Augmented and Mixed Reality (VAMR 2021, within HCII 2021), pp. 676–694',
    );
  });

  it('records the grant and the ORCID iD the HCII 2021 copy prints, which Jimmy confirmed (D118)', () => {
    expect(section('### 5.4 ')).toContain(
      '"National Science Foundation Grant #1736225 To Enact, To Tell, To Write: A Bridge to Expressive Writing through Digital Enactment"',
    );
    const links = section('## 13. ');
    const orcid = /ORCID: https:\/\/orcid\.org\/(\d{4}-\d{4}-\d{4}-\d{3}[\dX])/.exec(links)![1]!;
    expect(links.replace(/\s+/g, ' ')).toContain('Checked by Jimmy as his, Dec 18, 2026 (D118)');
    // ISO 7064 11,2: the check digit ORCID uses.
    const digits = orcid.replace(/-/g, '');
    let total = 0;
    for (const digit of digits.slice(0, -1)) total = (total + Number(digit)) * 2;
    const check = (12 - (total % 11)) % 11;
    expect(digits.at(-1)).toBe(check === 10 ? 'X' : String(check));
    // Linked once, from the Elsewhere links (D118), and from nowhere else.
    const files = (dir: string): string[] =>
      readdirSync(join(ROOT, dir)).flatMap((name) =>
        statSync(join(ROOT, dir, name)).isDirectory()
          ? files(join(dir, name))
          : /\.(astro|ts|tsx|md|mdx|ya?ml|json)$/.test(name)
            ? [join(dir, name)]
            : [],
      );
    const linking = files('src').filter((file) => /orcid\.org/i.test(read(file)));
    expect(linking).toEqual([join('src', 'data', 'site.ts')]);
    expect(read('src', 'data', 'site.ts')).toContain(`href: 'https://orcid.org/${orcid}'`);
  });
});

describe('what stays out of this public repository (D86, D87)', () => {
  // The talk's version of the demo runs on Cloudflare; its address, the prototype's own
  // repository and how its data are stored stay out of this repository. The slides print the
  // address, and Jimmy's message of Nov 29, 2026 relayed the rest; only the words of facts.md
  // §5.3 ("Cloudflare Workers with a D1 database") are written here.
  const HOST = /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:workers|pages)\.dev\b/i;
  /**
   * The one exception (D93): the LociVision live version, which Jimmy runs himself and asked the
   * site to link. Every other workers.dev or pages.dev host stays out, the talk's version first.
   */
  const LOCIVISION_LIVE = 'locivision-demo.raon-3fc.workers.dev';
  const DEV_URL = /https?:\/\/[^\s"'<>)]*\.(?:workers|pages)\.dev/i;
  /** The prototype's own repository, by name (built here so this file does not name it). */
  const REPOSITORY = new RegExp(['CSUDT', 'Prototype'].join('_'), 'i');
  /** A link to it, with or without its scheme. */
  const REPOSITORY_URL = new RegExp(
    `(?:https?://|\\b(?:www\\.)?github\\.com[/:])[^\\s"'<>)]*${['CSUDT', 'Prototype'].join('_')}`,
    'i',
  );
  /** How the talk's version stores its data: bindings, tables, database ids. */
  const STORAGE = /\bbindings?\b|d1_databases|database_id|\bcreate table\b|\btable names?\b/i;
  /** "D1" only in "D1 database". */
  const D1 = /\bD1\b(?! database)/;
  /** Details of running it. */
  const RUNNING = /\b(?:accounts?|api keys?|keys?|costs?|limits?|quotas?|usage)\b/i;

  /** The files D87 changed, besides this one. */
  const CHANGED = [
    'content/facts.md',
    'content/qa-library.yaml',
    'docs/DECISIONS.md',
    'docs/SITE_PLAN.md',
    'src/content/builds/cs-udt.md',
    'src/content/themes/civic-digital-twins.mdx',
    'src/data/ambience.ts',
    'src/data/sketch-scenes.ts',
    'src/pages/demos/csudt/index.astro',
  ];
  const TESTS = [
    'tests/unit/csudt-claims.test.ts',
    'tests/unit/ambience.test.ts',
    'tests/unit/learners-teachers.test.ts',
    'tests/e2e/site.spec.ts',
  ];
  /** D87's row in the decision log. */
  const d87 = read('docs', 'DECISIONS.md')
    .split('\n')
    .find((row) => row.startsWith('| D87 |'));

  it('writes no address, repository name or storage detail into the files D87 changed', () => {
    for (const file of [...CHANGED, ...TESTS]) {
      const text = read(file).replaceAll(LOCIVISION_LIVE, '');
      expect(text, file).not.toMatch(HOST);
      expect(text, file).not.toMatch(DEV_URL);
      expect(text, file).not.toMatch(REPOSITORY);
    }
    // The decision log's older rows name the Worker's address kind and its tables (D09, D43);
    // D87's own row and the other files do not.
    expect(d87, 'the D87 row').toBeDefined();
    for (const [where, text] of [
      ...CHANGED.filter((file) => file !== 'docs/DECISIONS.md').map((file) => [file, read(file)]),
      ['the D87 row', d87!],
    ]) {
      expect(text, where).not.toMatch(STORAGE);
      expect(text, where).not.toMatch(D1);
    }
  });

  it('says nothing about running the talk’s version beyond its hosting line', () => {
    for (const [where, text] of [
      ['facts.md §5.3', CIVIC],
      ['the D87 row', d87!],
      ...Object.entries(PAGES),
    ])
      expect(text.replace(/’/g, "'"), where).not.toMatch(RUNNING);
  });

  it('has no address of a workers.dev or pages.dev host but LociVision’s live version (D93), and no link to the prototype’s repository, anywhere', () => {
    for (const file of textFiles('.')) {
      const text = read(file).replaceAll(LOCIVISION_LIVE, '');
      expect(text, file).not.toMatch(HOST);
      expect(text, file).not.toMatch(DEV_URL);
      expect(text, file).not.toMatch(REPOSITORY_URL);
    }
  });

  it('lets LociVision’s live address through only, and never on a CS-UDT page (D93)', () => {
    // The exception is that exact host: a look-alike, or another app on the same account, fails.
    expect(`https://${LOCIVISION_LIVE}`.replaceAll(LOCIVISION_LIVE, '')).not.toMatch(HOST);
    // Look-alikes, put together here so that this file holds no other such address itself.
    for (const other of [
      ['csudt-demo', 'raon-3fc', 'workers', 'dev'].join('.'),
      ['locivision-demo2', 'raon-3fc', 'workers', 'dev'].join('.'),
    ]) {
      expect(other.replaceAll(LOCIVISION_LIVE, ''), other).toMatch(HOST);
    }
    for (const [where, text] of Object.entries(PAGES)) {
      expect(text, where).not.toContain(LOCIVISION_LIVE);
    }
  });
});

describe('the demo files on this site, as changed on Dec 11, 2026 (facts.md §5.3)', () => {
  // Jimmy, Dec 11, 2026: join the two halves with localStorage, serve the map and QR-code
  // libraries from this site, and fix the labels that did not match what the copy does.
  const DIR = join('public', 'demos', 'csudt');
  const dashboard = read(DIR, 'csudt_dashboard.html');
  const client = read(DIR, 'csudt_mobile.html');
  const VENDOR = {
    'maplibre-gl-3.6.2': ['maplibre-gl.js', 'maplibre-gl.css', 'LICENSE.txt', 'NOTES.md'],
    'qrcodejs-1.0.0': ['qrcode.min.js', 'LICENSE', 'NOTES.md'],
  };

  it('loads its libraries from this site, each with its license and notes', () => {
    for (const [name, files] of Object.entries(VENDOR)) {
      for (const file of files)
        expect(statSync(join(ROOT, DIR, 'vendor', name, file)).isFile(), `${name}/${file}`).toBe(
          true,
        );
      const notes = read(DIR, 'vendor', name, 'NOTES.md');
      expect(notes, name).toContain('Changed: nothing');
    }
    expect(read(DIR, 'vendor', 'maplibre-gl-3.6.2', 'LICENSE.txt')).toContain(
      'Copyright (c) 2023, MapLibre contributors',
    );
    expect(read(DIR, 'vendor', 'qrcodejs-1.0.0', 'LICENSE')).toContain('The MIT License (MIT)');
    expect(dashboard).toContain('href="vendor/maplibre-gl-3.6.2/maplibre-gl.css"');
    expect(dashboard).toContain('"vendor/maplibre-gl-3.6.2/maplibre-gl.js"');
    expect(client).toContain('<script src="vendor/qrcodejs-1.0.0/qrcode.min.js" defer></script>');
    // The only other host either file names is OpenStreetMap's tile server (and the SVG and
    // XHTML namespaces, which are names, not requests).
    for (const [name, file] of [
      ['dashboard', dashboard],
      ['client', client],
    ] as const) {
      const hosts = new Set(
        (file.match(/https?:\/\/[a-z0-9.-]+/gi) ?? []).map((url) => new URL(url).host),
      );
      expect([...hosts].sort(), name).toEqual(
        name === 'dashboard' ? ['tile.openstreetmap.org'] : [],
      );
      expect(file, name).not.toMatch(/unpkg\.com|cdnjs|jsdelivr/);
    }
  });

  it('labels the keyword rules as keyword rules, with no made-up confidence', () => {
    for (const [name, file] of [
      ['dashboard', dashboard],
      ['client', client],
    ] as const) {
      expect(file, name).not.toMatch(/\bLLM\b/);
      expect(file, name).not.toMatch(/\bconf(?:idence)?\b/i);
      expect(file, name).toContain('Keyword rule: ');
      expect(file, name).not.toMatch(/Share with (?:the )?community|Shared with the community/);
    }
    // A social post's category was typed into the replay by hand; no rule makes it.
    expect(dashboard).toContain('Replay’s category: ');
    expect(client).toContain('Note (keyword rules label it)');
  });

  it('keeps saying on screen what is simulated or synthetic', () => {
    for (const words of [
      'SIMULATED REPLAY · HURRICANE IRMA 2017',
      'Demo replay with SYNTHETIC events',
      'sensor readings simulated',
      'not an operational warning system',
      '(simulated)',
      '(synthetic)',
      'Real station, approx. location',
    ])
      expect(dashboard, words).toContain(words);
    for (const words of ['simulated Irma scenario', 'simulated feed for demo', '· synthetic'])
      expect(client, words).toContain(words);
  });

  it('puts the client at the replay moment facts.md gives, in both files', () => {
    expect(dashboard).toContain('const CLIENT_HOUR = 17.25;');
    expect(client).toContain('const CLIENT_HOUR = 17.25;');
    expect(client).toContain('replay time Sep 11, 11:15 AM EDT (hour 17.25 of 30)');
    expect(CIVIC).toContain(
      "the client's moment in the replay, Sep 11, 2017, 11:15 AM EDT (hour 17.25 of 30)",
    );
    // The dashboard's own rule and pace, as facts.md §5.3 gives them.
    expect(dashboard).toContain('const CELL = 0.025, WIN = 4, ANOM = 997;');
    expect(dashboard).toContain('let v=+slider.value+0.25;');
    expect(dashboard).toContain('},300);');
    expect(CIVIC).toContain('plays the 30 hours in 36 seconds (a step of 0.25 hours every 300 ms)');
    expect(dashboard).toContain(
      'Press Play: 30 simulated hours of Hurricane Irma run in 36 seconds.',
    );
    // Both files share the visitor's reports in one browser, under one storage name.
    expect(dashboard).toContain('const KEY = "csudt";');
    expect(client).toContain('const KEY = "csudt";');
    expect(dashboard).toContain('window.addEventListener("storage"');
    expect(client).toContain('window.addEventListener("storage"');
  });

  it('links back to the explainer, with the owner’s name, also without scripts', () => {
    for (const [name, file] of [
      ['dashboard', dashboard],
      ['client', client],
    ] as const) {
      expect(file, name).toContain(
        '<a class="back" href="/demos/csudt/">← CS-UDT demo · Nanjie (Jimmy) Rao</a>',
      );
      expect(file, name).toMatch(/<noscript>[\s\S]*href="\/demos\/csudt\/"[\s\S]*<\/noscript>/);
    }
  });

  it('gives the build page a Try it entry to the demo on this site', () => {
    expect(build.data.live).toEqual({
      href: '/demos/csudt/',
      note: expect.stringContaining('All community content is synthetic'),
    });
    expect(build.data.links ?? []).toEqual([]);
  });
});
