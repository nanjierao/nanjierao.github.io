// The findings of the backgrounds (D80, src/data/ambience.ts): every number they show must be in
// content/facts.md; every card's sentence and note are pinned word for word, beside the facts.md
// sentence each comes from, and so are its work and its threads; paper titles must be facts.md's
// own, threads must be words of the home page's word cloud, and nothing may come from the studies
// the site keeps out of them (the IEEE VR 2020 quiz result, the class study).
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import {
  ART_COLORS,
  CREATURES,
  DISSERTATION,
  FINDINGS,
  THREADS,
  WORKS,
  ambiencePayload,
  sentences,
  type PageLike,
  type PublicationLike,
  type WordLike,
} from '../../src/data/ambience.ts';
import { SCENES } from '../../src/data/sketch-scenes.ts';
import { CLASS_STUDY_FORBIDDEN } from './class-study-patterns.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const FACTS = readFileSync(join(ROOT, 'content', 'facts.md'), 'utf8').replace(/\*\*/g, '');
/** facts.md on one line, without emphasis marks and with straight apostrophes. */
const FACTS_LINE = FACTS.replace(/[*_]/g, '').replace(/\s+/g, ' ');
const plain = (text: string) => text.replace(/’/g, "'");
const PUBLICATIONS = parseYaml(
  readFileSync(join(ROOT, 'src', 'content', 'publications.yaml'), 'utf8'),
) as Array<PublicationLike & { verify?: boolean }>;
const WORDS = (
  parseYaml(readFileSync(join(ROOT, 'content', 'wordcloud.yaml'), 'utf8')) as { words: WordLike[] }
).words;
/** The research pages, with the titles their front matter gives them. */
const THEMES = join(ROOT, 'src', 'content', 'themes');
const PAGES: PageLike[] = readdirSync(THEMES).map((file) => {
  const front = /^---\n([\s\S]*?)\n---/.exec(readFileSync(join(THEMES, file), 'utf8'))![1]!;
  return { id: file.replace(/\.mdx?$/, ''), title: (parseYaml(front) as { title: string }).title };
});
const PAYLOAD = ambiencePayload(PUBLICATIONS, WORDS, PAGES);
const WORK_IDS: string[] = WORKS.map((work) => work.id);

/** Every string a visitor can read in the card. */
const COPY = [
  ...PAYLOAD.findings.flatMap((f) => [f.short, f.text, f.big ?? '', f.note ?? '']),
  ...PAYLOAD.threads.flatMap((t) => [t.term, t.line]),
  ...PAYLOAD.works.flatMap((w) => [w.label, w.venue, w.title, w.page.title]),
].filter(Boolean);

/** A research page as the payload links it. */
const page = (id: string) => ({
  href: `/research/${id}/`,
  title: PAGES.find((p) => p.id === id)!.title,
});

/** Numbers as written: "69.8", ".34", "1,130", "12" (a lone digit is a count on screen). */
const numbersIn = (text: string) =>
  (text.match(/(?<![\w.])(?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?|\.\d+)/g) ?? []).filter(
    (n) => !/^\d$/.test(n),
  );
const inFacts = (number: string) =>
  new RegExp(`(?<![\\d.,])${number.replace(/[.]/g, '\\.')}(?![\\d])`).test(FACTS);

describe('the findings of the backgrounds (D80)', () => {
  it('show only numbers that are in facts.md', () => {
    for (const text of COPY)
      for (const number of numbersIn(text))
        expect(inFacts(number), `"${number}" in "${text}" is not in facts.md`).toBe(true);
  });

  // Every card, whole: its work, its threads in their order, its sentence and its note exactly,
  // and the facts.md sentences they come from (apostrophes straightened there), each found in the
  // part of facts.md that gives it to that study. A sentence that turns a result around (10% and
  // 88% swapped, "lower" for "higher", a clause dropped), a note on the wrong card, a finding
  // filed under another paper or moved to another thread fails here, even though its numbers are
  // all still in facts.md.
  it('pin every card to its work, its threads, its words and facts.md’s sentence', () => {
    /** A passage of facts.md §5.1's Study 1, the asking study (the dissertation). */
    const study1 = (part: string) =>
      new RegExp(`Study 1 \\(asking\\): existing transcripts(?:(?!Study 2 \\().)*${part}`);
    /** A passage of facts.md §5.1's Study 2, the records study (IEEE ICALT 2026). */
    const study2 = (part: string) =>
      new RegExp(`Study 2 \\(reading records; IEEE ICALT 2026\\)(?:(?!Takeaways).)*${part}`);
    const RECORDS = /^32 participants after data-quality screening\.$/;
    const RECORDS_FACTS = study2(
      '77 initial participants, 32 retained after data-quality screening',
    );
    const ASKING = /^35 college students tutored by an interest-based LLM tutor\.$/;
    const ASKING_FACTS =
      /Study 1 \(asking\): existing transcripts of 35 college students tutored by an interest-based LLM tutor/;
    const CAVEAT =
      /^Inferred does not mean false, and an inferred claim may still be true\. The check compares claims with what the student provided; it does not test truth\.$/;
    const CAVEAT_FACTS =
      /an inferred claim may still be true\. The check compares claims with what the student provided; it does not test truth/;
    const I21 = 'icalt-2021-visual-efficiency';
    const I26 = 'icalt-2026-interest-extraction';
    const CITY = 'dtrue-2026-csudt-framework';
    const cards: Record<
      string,
      {
        work: string;
        threads: string[];
        /** The number set large, and whether the sentence starts with it. */
        big?: string;
        lead?: true;
        text: RegExp;
        note?: RegExp;
        facts: RegExp[];
      }
    > = {
      'Story illustrations for teachers': {
        work: I21,
        threads: ['teacher support tools'],
        text: /^In the study, the story illustration, and to a lesser extent the mind map, lowered the mental effort and the time needed to take in the information\.$/,
        note: /^Three visualizations compared in a hypothetical teaching scenario \(IEEE ICALT 2021\)\.$/,
        facts: [
          /ICALT 2021: a within-subjects study of three visualizations of students' personal relevant information \(plain text, a graphical mind map, a story illustration\) in a hypothetical teaching scenario/,
          /ICALT 2021: .{0,400}the story illustration and, to a lesser extent, the mind map lowered mental effort and the time needed to take in the information/,
        ],
      },
      'PRIS compared with notecards': {
        work: 'hcii-2022-information-retrieval',
        threads: ['teacher support tools'],
        text: /^PRIS was compared with notecards\. With PRIS, usability was better, the teacher’s cognitive load was lower, and personalized teaching happened more often\.$/,
        note: /^8 participants each taught as the teacher in simulated online classes on Zoom, and four researchers played the students\.$/,
        facts: [
          /HCII 2022: PRIS, .{0,200}compared with notecards, it showed better usability, lower teacher cognitive load and more frequent personalized teaching behaviors/,
          /Simulated online classes on Zoom: each of the 8 participants \(university students\) taught as the teacher, and 4 researchers acted as the students/,
        ],
      },
      'Three categories of context': {
        work: 'icalt-2023-context-for-contextualizing',
        threads: ['teacher support tools'],
        text: /^From the focus groups, the paper identifies three categories of context, time, activity and location, each tied to the lesson and to students’ prior experiences\.$/,
        note: /^The paper turns them into design implications for adaptive teacher support systems\.$/,
        facts: [
          /ICALT 2023: focus groups with teachers about contextualizing; three categories of context \(time, activity, location\), tied to the lesson and to students' prior experiences; design implications for adaptive teacher support systems/,
        ],
      },
      'Interests confirmed, by source': {
        work: I26,
        threads: ['asking vs. reading records', 'social media posts'],
        big: '69.8%',
        text: /^Students confirmed 69\.8% of the interests found in browsing history and 56\.3% of those found in posts\.$/,
        note: RECORDS,
        facts: [
          study2(
            'Browsing history had higher precision: 69\\.8% confirmed vs\\. 56\\.3% for posts',
          ),
          RECORDS_FACTS,
        ],
      },
      'More grounded detail in posts': {
        work: I26,
        threads: ['grounded vs. inferred', 'social media posts'],
        big: '2.14',
        text: /^Posts’ explanations carried more grounded information per confirmed interest \(2\.14 units compared with 1\.58\)\.$/,
        facts: [
          study2(
            "Posts' explanations carried more grounded information per confirmed interest \\(2\\.14 vs\\. 1\\.58 grounded units",
          ),
        ],
      },
      'What the two sources added': {
        work: I26,
        threads: ['asking vs. reading records'],
        big: '38.2%',
        lead: true,
        text: /^38\.2% of each student’s validated interests, on average: confirmed interests the two sources added that were missing from the self-report form\.$/,
        note: RECORDS,
        facts: [
          study2(
            "Together they added confirmed interests missing from the self-report form: 38\\.2% of each participant's validated interests on average",
          ),
          RECORDS_FACTS,
        ],
      },
      'Situational interests the sources added': {
        work: I26,
        threads: ['interest phases'],
        big: '54%',
        lead: true,
        text: /^54% of the interests missing from self-report were in the two situational phases\.$/,
        note: RECORDS,
        facts: [
          study2(
            'missing from the self-report form: .*; 54% of those missing interests were in the two situational phases',
          ),
          RECORDS_FACTS,
        ],
      },
      'Asking, teaching, records': {
        work: DISSERTATION,
        threads: ['asking vs. reading records'],
        text: /^In the dissertation’s words: “Asking gives the interest in the student’s own words, teaching draws out what the student knows about it, and data sources, used with consent, add interests the student did not name\.”$/,
        facts: [
          /Takeaways \(the dissertation's own wording, OK to quote\): .{0,200}"Asking gives the interest in the student's own words, teaching draws out what the student knows about it, and data sources, used with consent, add interests the student did not name\."/,
        ],
      },
      'What students said when asked': {
        work: DISSERTATION,
        threads: ['asking vs. reading records', 'LLM tutors'],
        big: '2.5',
        lead: true,
        text: /^2\.5 units, on average, in the reply to the tutor’s opening question; 29% said nothing beyond the interest’s name\.$/,
        note: ASKING,
        facts: [
          study1(
            "The reply to the tutor's opening question had a mean of 2\\.5 units, and 29% of participants said nothing beyond the interest's name",
          ),
          ASKING_FACTS,
        ],
      },
      'Domain knowledge, added later': {
        work: DISSERTATION,
        threads: ['LLM tutors'],
        big: '88%',
        text: /^Knowledge of the interest’s domain was 10% of the units in the reply to the tutor’s opening question, but 88% of the units added later, while using the interest in teaching\.$/,
        note: /^Counts: 9 of 86 units in the reply; 29 of 33 added later, from 14 participants\.$/,
        facts: [
          study1(
            "Knowledge of the interest's domain was 10% of the units in that reply \\(9 of 86\\) but 88% of the units participants added later, while using the interest during teaching \\(29 of 33, from 14 participants\\)",
          ),
        ],
      },
      'Disclosure and usefulness': {
        work: DISSERTATION,
        threads: ['LLM tutors', 'asking vs. reading records'],
        big: 'r = .34',
        text: /^More disclosure went with higher perceived usefulness of the interest-based session \(r = \.34\), but not significantly with motivation, relatedness or quiz scores\.$/,
        note: /^The asking study reports an association, not an effect, because what students disclosed was not assigned\.$/,
        facts: [
          study1(
            'More disclosure went with higher perceived usefulness of the interest-based session \\(r = \\.34;[^)]*\\), but not significantly with motivation, relatedness, or quiz scores',
          ),
          /the dissertation's Study 1 reports an association, not an effect, because what students disclosed was not assigned/,
        ],
      },
      'Interests in a later phase': {
        work: DISSERTATION,
        threads: ['interest phases', 'LLM tutors'],
        big: '12 of 35',
        lead: true,
        text: /^12 of 35 participants’ disclosures placed the interest in an individual \(later\) phase\.$/,
        note: ASKING,
        facts: [
          study1(
            "12 of the 35 participants' disclosures placed the interest in an individual \\(later\\) phase",
          ),
          ASKING_FACTS,
        ],
      },
      'Inferred units in the explanations': {
        work: DISSERTATION,
        threads: ['grounded vs. inferred'],
        big: '44.7%',
        text: /^In the records study I checked every unit of information the LLM stated about a student\. Of 1,130 units in its explanations, 505 \(44\.7%\) were inferred: the student’s own material did not show them\.$/,
        note: CAVEAT,
        facts: [
          /5\.2 Grounding: .{0,300}Study 2 extractor: the 384 explanations contained 1,130 units . 625 grounded and 505 \(44\.7%\) inferred/,
          CAVEAT_FACTS,
        ],
      },
      'What the tutor inferred': {
        work: DISSERTATION,
        threads: ['grounded vs. inferred', 'LLM tutors'],
        big: '59.6%',
        text: /^Of the 57 units the asking study’s tutor stated about students’ interests, 34 \(59\.6%\) were inferred and 23 \(40\.4%\) grounded in something the student had said\.$/,
        note: CAVEAT,
        facts: [
          /Study 1 tutor \(Appendix E\): of the 57 units the tutor asserted about participants' interests, 34 \(59\.6%\) were inferred and 23 \(40\.4%\) grounded in something the participant had said/,
          CAVEAT_FACTS,
        ],
      },
      'Returning to hand enactments': {
        work: 'icids-2026-hands-as-narrators',
        threads: ['hand enactment'],
        text: /^Returning to recorded hand enactments took about a quarter of writing time\. The paper describes four strategies and five behaviorally inferred reasons\.$/,
        note: /^24 participants in a two-part study\.$/,
        facts: [
          /Hands as Narrators \(ICIDS 2026, full paper\): .{0,200}two-part study, N = 24; returning to recorded hand enactments took about a quarter of writing time; four strategies, five behaviorally inferred reasons/,
        ],
      },
      // The replay with the conditions the DTRUE 2026 abstract gives (facts.md §5.3, D86): the
      // first confirmation came with simulated phone barometers, and the counts by hour 19 come
      // with what official stations alone gave. Each card is shown alone, so each carries the
      // abstract's sentence on what the confirmations mean: the first confirmed cell is not a
      // flood. The channels "coincided", the abstract's word; its rule takes no account of content.
      'When three channels coincided': {
        work: CITY,
        threads: ['crowd-sourced sensing', 'social media posts'],
        big: '10.8 hours',
        lead: true,
        text: /^10\.8 hours into a 30-hour simulated replay modeled on Hurricane Irma, three channels first coincided in one cell \(with simulated phone barometers\)\.$/,
        // The text names the hurricane; the note does not say again what the replay is modeled
        // on, nor how the live demo and the copy on this site parse posts (D87), which the rule's
        // confirmations do not depend on.
        note: /^Simulated: the reports and posts are synthetic\. Data from: sensors, citizen reports and social posts\. With a citywide simulated pressure drop, confirmations mark where reports and posts coincided: mechanism behavior, not detection performance\.$/,
        facts: [
          /Simulated replay modeled on Hurricane Irma \(Sep 10–12, 2017\), with simulated phone barometers in 14 neighborhoods: first three-channel confirmation 10\.8 hours into a 30-hour replay/,
          /the phone-barometer run's first confirmed cell comes at about 10\.8 hours/,
          /Everything in the demo is labeled SIMULATED/,
          /convergence rule \(sensor anomaly \+ citizen report \+ social post in the same map cell\)/,
          /With a citywide simulated pressure drop, confirmations mark where reports and posts coincided: mechanism behavior, not detection performance\."/,
          /that cell is a store-shortage report and a post asking for supplies, with the citywide pressure drop, not a flood/,
        ],
      },
      'By hour 19 of the replay': {
        work: CITY,
        threads: ['crowd-sourced sensing'],
        text: /^By hour 19, simulated phone barometers in 14 neighborhoods gave four confirmed cells and three open quests; official stations alone, as in a zero-install deployment, gave one\.$/,
        note: /^Simulated: the replay is modeled on a past hurricane, and the reports and posts are synthetic\. With a citywide simulated pressure drop, confirmations mark where reports and posts coincided: mechanism behavior, not detection performance\.$/,
        facts: [
          /simulated phone barometers in 14 neighborhoods gave four confirmed cells and three open quests by hour 19; official stations alone, as in a zero-install deployment, gave one\. With a citywide simulated pressure drop, confirmations mark where reports and posts coincided: mechanism behavior, not detection performance\./,
          /Everything in the demo is labeled SIMULATED/,
        ],
      },
    };
    // What the browser receives, read back: the card is pinned, not only the source array.
    const received = PAYLOAD.findings.map((f) => ({
      ...f,
      work: PAYLOAD.works[f.w]!.id,
      threads: f.t.map((i) => PAYLOAD.threads[i]!.term),
    }));
    expect(received.map((f) => f.short).sort()).toEqual(Object.keys(cards).sort());
    for (const f of received) {
      const card = cards[f.short]!;
      expect(f.work, f.short).toBe(card.work);
      expect(f.threads, f.short).toEqual(card.threads);
      expect(f.big, f.short).toBe(card.big);
      expect(Boolean(f.lead), f.short).toBe(Boolean(card.lead));
      expect(f.text, f.short).toMatch(card.text);
      if (card.note) expect(f.note, f.short).toMatch(card.note);
      else expect(f.note, f.short).toBeUndefined();
      for (const source of card.facts) expect(FACTS_LINE, f.short).toMatch(source);
    }
    // The one thread line written here, with the facts.md sentences it joins. For the flood twin
    // the line says only that posts are one of its three channels (D86): the live demo parsed
    // them with Claude, the copy on this site with keyword rules (facts.md §5.3, D87).
    const postsLine = THREADS.find((t) => t.term === 'social media posts')!.line!;
    expect(postsLine).toMatch(
      /^An LLM reads posts for a student’s interests; in a flood twin, posts are one of three channels\.$/,
    );
    expect(FACTS_LINE).toMatch(
      /An LLM extracted interests, with explanations, from each student's samples of browsing history and social-media posts/,
    );
    expect(FACTS_LINE).toMatch(
      /three-channel convergence rule \(sensor anomaly \+ citizen report \+ social post in the same map cell\)/,
    );
    expect(FACTS_LINE).toContain(
      'In the live demo at DTRUE 2026, a server sent each report and post to an LLM (Claude) to parse into a hazard event, with keyword rules as a fallback. The copy on this site has no server and uses keyword rules only.',
    );
    expect(postsLine).not.toMatch(/flood(?:ing)? [^;]*LLM|LLM[^;]*flood/i);
  });

  it('say on every card from the flood replay that its data are simulated', () => {
    const replay = FINDINGS.filter((f) => f.work === 'dtrue-2026-csudt-framework');
    expect(replay.length).toBeGreaterThan(0);
    for (const f of replay)
      expect(`${f.text} ${f.note ?? ''}`, f.short).toMatch(/simulated|synthetic/i);
  });

  it('keep the §5.2 caveat with every inferred share', () => {
    for (const finding of FINDINGS.filter((f) => /inferred/.test(f.text) && /%/.test(f.text))) {
      expect(finding.note, finding.short).toContain('Inferred does not mean false');
      expect(finding.note, finding.short).toContain('does not test truth');
    }
  });

  it('take the scenes’ results from the scene of the same paper', () => {
    for (const scene of SCENES.filter((s) => s.paper))
      for (const result of scene.results) {
        const finding = FINDINGS.find((f) => f.text.endsWith(result.text));
        if (finding) expect(finding.work, result.text).toBe(scene.paper);
      }
  });

  it('give every work its title exactly as facts.md has it, and link its citation', () => {
    expect(PAYLOAD.works.map((w) => w.id)).toEqual(WORK_IDS);
    // The timeline's labels: each venue's short name and the year.
    expect(PAYLOAD.works.map((w) => w.label)).toEqual([
      'ICALT 2021',
      'HCII 2022',
      'ICALT 2023',
      'ICALT 2026',
      'Dissertation 2026',
      'ICIDS 2026',
      'DTRUE 2026',
    ]);
    for (const work of PAYLOAD.works) {
      expect(FACTS_LINE, work.id).toContain(plain(work.title));
      if (work.id === DISSERTATION) expect(work.href).toBe('/research/interest-identification/');
      else expect(work.href).toBe(`/publications/#${work.id}`);
    }
    // Its research page, with that page's title: never the class study's.
    const pages = Object.fromEntries(PAYLOAD.works.map((w) => [w.id, w.page]));
    expect(pages).toEqual({
      'icalt-2021-visual-efficiency': page('teacher-support'),
      'hcii-2022-information-retrieval': page('teacher-support'),
      'icalt-2023-context-for-contextualizing': page('teacher-support'),
      'icalt-2026-interest-extraction': page('interest-identification'),
      [DISSERTATION]: page('interest-identification'),
      'icids-2026-hands-as-narrators': page('embodied-learning'),
      'dtrue-2026-csudt-framework': page('civic-digital-twins'),
    });
    // Each work has a finding, and each finding a listed work.
    expect(new Set(PAYLOAD.findings.map((f) => f.w)).size).toBe(WORKS.length);
    expect(PAYLOAD.findings).toHaveLength(FINDINGS.length);
  });

  it('give each work its own creature and an art color that art.css defines', () => {
    const css = readFileSync(join(ROOT, 'src', 'scripts', 'ambience', 'art.css'), 'utf8');
    for (const work of PAYLOAD.works) {
      expect(CREATURES, work.id).toContain(work.creature);
      expect(ART_COLORS, work.id).toContain(work.color);
      // An explicit color (D84): the carriers sit on the art, not on the page (D80's pale mixes
      // with the page color are gone).
      expect(css, work.color).toMatch(new RegExp(`--amb-${work.color}:\\s*#[0-9a-f]{6};`));
    }
    expect(new Set(WORKS.map((w) => w.creature)).size).toBe(WORKS.length);
    // Today's mapping, which Jimmy confirms (D80).
    expect(Object.fromEntries(WORKS.map((w) => [w.id, `${w.creature} ${w.color}`]))).toEqual({
      'icalt-2021-visual-efficiency': 'starfish warm',
      'hcii-2022-information-retrieval': 'crab rose',
      'icalt-2023-context-for-contextualizing': 'jellyfish violet',
      'icalt-2026-interest-extraction': 'fish blue',
      [DISSERTATION]: 'turtle green',
      'icids-2026-hands-as-narrators': 'octopus paper',
      'dtrue-2026-csudt-framework': 'whale sand',
    });
  });

  it('use word-cloud terms as threads, at most two per finding, and join findings', () => {
    for (const thread of THREADS)
      expect(
        WORDS.some((word) => word.text === thread.term),
        thread.term,
      ).toBe(true);
    for (const finding of FINDINGS) {
      expect(finding.threads.length, finding.short).toBeGreaterThan(0);
      expect(finding.threads.length, finding.short).toBeLessThanOrEqual(2);
      for (const term of finding.threads)
        expect(
          THREADS.some((t) => t.term === term),
          term,
        ).toBe(true);
    }
    // Every thread but the one on hand enactment joins at least two findings.
    for (const thread of THREADS) {
      const count = FINDINGS.filter((f) => f.threads.includes(thread.term)).length;
      expect(count, thread.term).toBeGreaterThanOrEqual(thread.term === 'hand enactment' ? 1 : 2);
    }
    // The card draws a timeline only where a finding's thread reaches another paper; these three
    // stay inside their own paper, and the card links its research page instead.
    const inside = FINDINGS.filter(
      (f) =>
        !f.threads.some((term) =>
          FINDINGS.some((other) => other.work !== f.work && other.threads.includes(term)),
        ),
    ).map((f) => f.short);
    expect(inside).toEqual([
      'Domain knowledge, added later',
      'Returning to hand enactments',
      'By hour 19 of the replay',
    ]);
    // The word cloud's blurb is used wherever no line of its own is written.
    for (const [i, thread] of THREADS.entries())
      if (!thread.line)
        expect(PAYLOAD.threads[i]!.line).toBe(
          WORDS.find((word) => word.text === thread.term)!.blurb,
        );
  });

  it('set a large number only where the text shows it, and start the text with a lead', () => {
    for (const finding of FINDINGS) {
      if (!finding.big) continue;
      expect(finding.text, finding.short).toContain(finding.big);
      if (finding.lead) expect(finding.text.startsWith(finding.big), finding.short).toBe(true);
    }
  });

  it('leave out the IEEE VR 2020 study, the class study and participants’ words', () => {
    expect(WORK_IDS).not.toContain('ieeevr-2020-ar-smart-glasses');
    const all = COPY.join(' ');
    // facts.md §5.1 retires "self-report missed 38%".
    expect(all).not.toMatch(/self-report(?: form)? missed|missed by (?:the )?self-report/i);
    expect(all).not.toMatch(/data-analysis-through-ai/);
    // The AR glasses study and its quiz result (experiments.ts: which app scored 52.9 or 38.9).
    expect(all).not.toMatch(/smart glasses|AR glasses|spoken request|object detection/i);
    expect(all).not.toMatch(/52\.9|38\.9|t\(24\)|17 of 25/);
    expect(all).not.toMatch(/autoethnograph|class study|data analysis through/i);
    for (const [what, pattern] of CLASS_STUDY_FORBIDDEN.filter(([w]) => w !== 'a head count'))
      expect(all, what).not.toMatch(pattern);
    // The only quotation is the dissertation's own takeaway, which facts.md §5.1 allows.
    const quotes = [...all.matchAll(/“([^”]+)”/g)].map((m) => m[1]!);
    expect(quotes).toHaveLength(1);
    expect(FACTS_LINE).toContain(plain(quotes[0]!));
    expect(all).not.toMatch(/TODO|VERIFY|DRAFT|—/);
    expect(all).not.toMatch(/\b(passionate|cutting-edge|leverage|innovative)\b/i);
    expect(all).not.toMatch(/best (short )?paper|nominat/i);
  });

  it('split sentences at their ends, not at decimal points', () => {
    expect(sentences('Students confirmed 69.8% of them. Posts carried 2.14 units.')).toEqual([
      'Students confirmed 69.8% of them.',
      'Posts carried 2.14 units.',
    ]);
  });

  it('leave out a finding whose work the site does not list', () => {
    const without = PUBLICATIONS.filter((p) => p.id !== 'icids-2026-hands-as-narrators');
    const payload = ambiencePayload(without, WORDS, PAGES);
    expect(payload.works.map((w) => w.id)).not.toContain('icids-2026-hands-as-narrators');
    expect(payload.findings.length).toBe(
      FINDINGS.filter((f) => f.work !== 'icids-2026-hands-as-narrators').length,
    );
    for (const finding of payload.findings) expect(finding.w).toBeLessThan(payload.works.length);
  });
});

describe('the art tokens of the backgrounds (D84)', () => {
  const DIR = join(ROOT, 'src', 'scripts', 'ambience');
  /** The custom properties each block of a stylesheet sets: the light one, then the dark ones. */
  const blocks = (file: string) =>
    [...readFileSync(join(DIR, file), 'utf8').matchAll(/\{([^{}]*--amb-[^{}]*)\}/g)].map((match) =>
      Object.fromEntries(
        [...match[1]!.matchAll(/(--amb-[\w-]+):\s*([^;]+);/g)].map((m) => [
          m[1],
          m[2]!.replace(/\s+/g, ' ').trim(),
        ]),
      ),
    );

  for (const [art, file, look] of [
    ['sea', 'sea.css', 'sea-look.ts'],
    ['pieces', 'pieces.css', 'pieces-look.ts'],
  ] as const)
    it(`give ${art} a color for every token its painter reads, in both themes alike`, () => {
      const [light, dark, darkByToggle] = blocks(file);
      // The dark theme is set twice, as tokens.css does: following the system, and by the toggle.
      expect(dark).toEqual(darkByToggle);
      expect(Object.keys(dark!).sort()).toEqual(
        Object.keys(light!)
          .filter((name) => name !== '--amb-pieces-haze')
          .sort(),
      );
      const source = readFileSync(join(DIR, look), 'utf8');
      const names = [
        .../export const tokens = \[([^\]]*)\]/.exec(source)![1]!.matchAll(/'(\w+)'/g),
      ].map((m) => m[1]);
      expect(names.length).toBeGreaterThan(5);
      for (const name of names) {
        const value = light![`--amb-${art}-${name}`];
        expect(value, name).toBeDefined();
        // Lists of colors (#rrggbb or #rgb), or the page's own tokens.
        for (const color of value!.split(' '))
          expect(color, name).toMatch(/^(#[0-9a-f]{3}|#[0-9a-f]{6}|var\(--color-[\w-]+\))$/);
      }
    });
});
