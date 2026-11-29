// The CS-UDT prototype as the DTRUE 2026 extended abstract states it (D86). Jimmy's own copy of
// the abstract (Nov 29, 2026, p. 1) says that the LLM step is the design's and that the demo
// substitutes keyword rules for it, and gives the replay's counts with the conditions they come
// with; facts.md §5.3 quotes it. Every page that describes the prototype says no more than that:
// no LLM pipeline as built, no counts "at the storm's peak", no official-only sensor in the rule,
// and the replay's numbers with their conditions and with the abstract's sentence on what a
// confirmation means, each number found in facts.md §5.3. Where the lines D86 rewrote say how
// the channels meet, they use the abstract's words ("present", "coincided"), not "agree": its rule
// confirms whatever their content. The files Jimmy sent stay out of the repository (facts.md §6,
// D78), and so does the outside demo address that his slides print.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { FINDINGS, THREADS } from '../../src/data/ambience.ts';
import { CSUDT_REPLAY } from '../../src/data/figures.ts';
import { SCENES } from '../../src/data/sketch-scenes.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');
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
      expect(plainText).not.toMatch(/LLM pipeline|parsed by an LLM|LLM-parsed/i);
      expect(plainText).not.toMatch(/storm's peak|at the peak/i);
      expect(plainText).not.toMatch(/official sensor/i);
      // Any sentence that has an LLM parse says it is the design's; the page names the rules.
      const parsing = sentencesOf(plainText).filter((s) => /\bLLM\b/.test(s) && /\bpars/i.test(s));
      for (const sentence of parsing) expect(sentence, page).toMatch(/design/);
      if (parsing.length > 0) expect(plainText, page).toMatch(/keyword rules/);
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
      'When three channels coincided',
      'By hour 19 of the replay',
    ]);
    for (const f of cards) expect(`${f.text} ${f.note ?? ''}`, f.short).toContain(ABSTRACT.meaning);
  });

  it('says how the channels meet in the abstract’s words where D86 rewrote it, not "agree"', () => {
    // The abstract's rule confirms "whatever their content"; its quest comes "When only two are
    // present"; its replay's confirmations "mark where reports and posts coincided". The site's
    // other "agree" wording (the scene's steps and verdicts, the Flow figure) waits on Jimmy.
    const rewritten: Record<string, string> = {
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
    expect(city.results[0]!.text).toContain('three channels first coincided in one cell');
    expect(answers['digital-twin']).toContain(
      "a sensor anomaly, a resident's report, and a social post co-occur in the same map cell",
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

  it('gives the build page the abstract’s rule, the replay word for word, and no AI mark (D61)', () => {
    expect(datasheet.Pipeline).toBe(
      'In the design, an LLM parses citizen reports and social posts into hazard events; the demo substitutes keyword rules for the LLM',
    );
    expect(datasheet.Verification).toBe(
      'Three-channel convergence rule: a sensor anomaly, a citizen report and a social post in the same ~2.8 km grid cell, within ±4 h of one of them, whatever their content',
    );
    // "Fixed" in the abstract's sense, set in advance (not "repaired").
    expect(datasheet.Engagement).toBe(
      'When only two channels are present, nearby residents get a one-tap verification quest; in the demo, the quests are set in advance',
    );
    expect(CIVIC).toContain(`("${ABSTRACT.fixed}")`);
    expect(datasheet.Replay).toBe(
      `Simulated ${hours}-hour replay modeled on Hurricane Irma (Sep 10–12, 2017): with simulated phone barometers in ${neighborhoods} neighborhoods, the first three-channel confirmation came ${firstConfirmation.display} hours in, and by hour ${byHour.hour} there were ${COUNTS}; ${STATIONS_ALONE}. ${ABSTRACT.meaning.replace(/\.$/, '')}`,
    );
    // The matrix on /builds answers "what has he built with X?": the LLM step is not built.
    expect(build.data.areas).toEqual(['web']);
    expect(build.data.tags).not.toContain('LLM pipeline');
  });

  it('says on the demo page that keyword rules do the parse, whatever the demo’s labels say', () => {
    const demo = PAGES['/demos/csudt/']!.replace(/\s+/g, ' ');
    expect(demo).toContain(
      'In the design, an LLM parses the reports and posts; in this demo, keyword rules do, even where its labels say “LLM”.',
    );
    // facts.md names the demo's labels for Jimmy, who decides whether they change.
    expect(CIVIC).toContain('Their labels call the keyword parse "LLM"');
    // The Q&A answer on his LLM work no longer counts the flood twin's parse among his builds.
    expect(answers['llm-skills']).not.toMatch(/flood/i);
    // The talk's QR codes point to a demo outside this site (facts.md §6); this site runs a
    // version of it, not the talk's own.
    expect(answers['talk-dtrue']).toContain(
      "A version of the talk's flood demo runs on this site.",
    );
    expect(answers['talk-dtrue']).not.toMatch(/from the talk is live/);
  });
});

describe('the files Jimmy sent on Nov 29, 2026 (facts.md §6, D86)', () => {
  const papers = section('## 6. ');

  it('records each file in facts.md §6, with what it waits on', () => {
    expect(papers).not.toContain('Still to come from Jimmy');
    expect(papers).toContain(
      'Jimmy sent the last three on Nov 29, 2026, [2], [6] and [10], with the slides of his DTRUE 2026 talk (D86). None is hosted yet',
    );
    for (const what of ['[2]', '[6]', '[10]', 'slides'])
      expect(papers).toContain(`\`TODO(jimmy)\` ${what}:`);
    // The paper's own precision beside the dissertation's, for Jimmy to choose.
    expect(papers).toContain('Table I (p. 3) prints precision 70.0% vs. 56.0%');
    expect(papers).toContain('cites [2] as pp. 59–63');
    expect(papers).toContain(
      'LNCS 12770, Virtual, Augmented and Mixed Reality (VAMR 2021, within HCII 2021), pp. 676–694',
    );
  });

  it('records the grant and the ORCID iD the HCII 2021 copy prints, the iD still to confirm', () => {
    expect(section('### 5.4 ')).toContain(
      '"National Science Foundation Grant #1736225 To Enact, To Tell, To Write: A Bridge to Expressive Writing through Digital Enactment"',
    );
    const links = section('## 13. ');
    const orcid = /ORCID: (\d{4}-\d{4}-\d{4}-\d{3}[\dX])/.exec(links)![1]!;
    expect(links).toContain('`TODO(jimmy)`: confirm it is yours before the site links it.');
    // ISO 7064 11,2: the check digit ORCID uses.
    const digits = orcid.replace(/-/g, '');
    let total = 0;
    for (const digit of digits.slice(0, -1)) total = (total + Number(digit)) * 2;
    const check = (12 - (total % 11)) % 11;
    expect(digits.at(-1)).toBe(check === 10 ? 'X' : String(check));
    // Not linked from the site until Jimmy confirms it.
    const files = (dir: string): string[] =>
      readdirSync(join(ROOT, dir)).flatMap((name) =>
        statSync(join(ROOT, dir, name)).isDirectory()
          ? files(join(dir, name))
          : /\.(astro|ts|tsx|md|mdx|ya?ml|json)$/.test(name)
            ? [join(dir, name)]
            : [],
      );
    for (const file of files('src')) expect(read(file), file).not.toMatch(/orcid\.org/i);
  });

  it('writes no outside demo address into the repository', () => {
    // His slides print a demo address under workers.dev that is not this site's; it stays out.
    const host = /\b[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev\b/i;
    for (const file of [
      join('content', 'facts.md'),
      join('docs', 'DECISIONS.md'),
      join('src', 'pages', 'demos', 'csudt', 'index.astro'),
    ])
      expect(read(file), file).not.toMatch(host);
  });
});
