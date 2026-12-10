// "Study at a glance" cards (D112, brief 06): every sentence and number in src/data/study-cards.ts
// comes from content/facts.md, from the sections the card names; each number a panel draws is in
// the card's "Figure data" table; the panels are honest (values match their display, start at zero
// and stay on their scale; parts add up); and the cards keep the rules that bite here: the §5.2
// caveat beside 44.7% and 59.6%, facts.md's own words for Study 1 (never the plan's "19/65" or the
// retired "name-only"), no IEEE VR 2020 scores (§5.10), §5.11's rules for PairAudit, and nothing
// about the class study (§5.9, content rule 12).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { GROUNDING, STUDY1_KNOWLEDGE, STUDY2_SOURCES } from '../../src/data/figures.ts';
import { PAIRAUDIT_FIGURES } from '../../src/data/pair-audit-figures.ts';
import {
  CARD_PAGES,
  INFERRED_CAVEAT,
  SCALE_CAVEAT,
  STUDY_CARDS,
  figureData,
  scaleCaption,
  type StudyCard,
} from '../../src/data/study-cards.ts';
import { CLASS_STUDY_FORBIDDEN } from './class-study-patterns.ts';
import { inFacts, numbersIn } from './facts-numbers.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');
const FACTS = read('content', 'facts.md').replace(/\*\*/g, '');
/** facts.md on one line, without emphasis marks, for matching sentences. */
const FACTS_LINE = FACTS.replace(/[*`]/g, '').replace(/\s+/g, ' ');
/** The cards use typographic quotes; facts.md straight ones. */
const plain = (text: string) => text.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');

const CARDS: StudyCard[] = Object.values(STUDY_CARDS);
const card = (key: keyof typeof STUDY_CARDS): StudyCard => STUDY_CARDS[key];

/** One numbered section of facts.md, from its heading to the next heading of its level or above. */
function section(number: string): string {
  const heading = number.includes('.') ? `### ${number.replace('.', '\\.')} ` : `## ${number}\\. `;
  const start = FACTS.search(new RegExp(`^${heading}`, 'm'));
  expect(start, `facts.md § ${number}`).toBeGreaterThanOrEqual(0);
  const body = FACTS.slice(FACTS.indexOf('\n', start));
  const end = body.search(number.includes('.') ? /^##+ /m : /^## /m);
  return FACTS.slice(start, FACTS.indexOf('\n', start)) + (end < 0 ? body : body.slice(0, end));
}

/** Every string a card shows: its fields, panels, notes, caveats, links' names and its table. */
function shown(item: StudyCard): string[] {
  const panels = item.found.panels.flatMap((panel) =>
    panel.kind === 'bars'
      ? [
          panel.title,
          scaleCaption(panel),
          ...panel.bars.flatMap((bar) => [bar.label, bar.display, bar.base ?? '']),
          panel.note ?? '',
        ]
      : [
          panel.title,
          `${panel.row.total.display} ${panel.row.total.unit}`,
          ...panel.row.segments.flatMap((part) => [part.display, part.label, part.share ?? '']),
          panel.note ?? '',
        ],
  );
  const table = figureData(item).groups.flatMap((group) => [
    group.title,
    ...group.rows.flat(),
    group.note ?? '',
  ]);
  return [
    item.title,
    item.where,
    item.question,
    item.design,
    item.measured,
    item.found.lead ?? '',
    ...(item.found.text ?? []),
    ...panels,
    ...item.caveats,
    item.related?.label ?? '',
    ...(item.figures ?? []).map((figure) => figure.label),
    ...table,
  ].filter(Boolean);
}

describe('study cards: where they are and what they hold', () => {
  it('are the five studies of brief 06, on the pages that present them', () => {
    expect(CARDS.map((item) => item.id)).toEqual([
      'study-1',
      'study-2',
      'hands',
      'ar-glasses',
      'pair-audit',
    ]);
    expect(Object.values(CARD_PAGES).flat()).toEqual(CARDS);
    const source: Record<string, string> = {
      '/research/interest-identification/': read(
        'src',
        'content',
        'themes',
        'interest-identification.mdx',
      ),
      '/research/embodied-learning/': read('src', 'content', 'themes', 'embodied-learning.mdx'),
      '/builds/pair-audit/': read('src', 'content', 'builds', 'pair-audit.mdx'),
    };
    const keys = Object.fromEntries(
      Object.entries(STUDY_CARDS).map(([key, item]) => [item.id, key]),
    );
    for (const [path, cards] of Object.entries(CARD_PAGES)) {
      const used = [...source[path]!.matchAll(/<StudyCard card=\{STUDY_CARDS\.(\w+)\} \/>/g)].map(
        (match) => match[1],
      );
      expect(used, path).toEqual(cards.map((item) => keys[item.id]));
    }
  });

  it('carry every row, and the scale caveat word for word wherever there are panels', () => {
    expect(SCALE_CAVEAT).toBe('Each panel has its own scale, starting at zero.');
    for (const item of CARDS) {
      for (const field of [item.title, item.where, item.question, item.design, item.measured])
        expect(field.trim(), item.id).not.toBe('');
      expect(item.question, item.id).toMatch(/\?$/);
      expect(item.found.panels.length + (item.found.text?.length ?? 0), item.id).toBeGreaterThan(0);
      expect(item.caveats.length, item.id).toBeGreaterThan(0);
      if (item.found.panels.length > 0) expect(item.caveats[0], item.id).toBe(SCALE_CAVEAT);
      else expect(item.caveats, item.id).not.toContain(SCALE_CAVEAT);
    }
  });

  it('put every number a panel draws in the card’s Figure data table', () => {
    for (const item of CARDS) {
      const table = figureData(item);
      expect(table.groups).toHaveLength(item.found.panels.length);
      const cells = table.groups
        .flatMap((group) => [...group.rows.flat(), group.note ?? ''])
        .join(' | ');
      for (const panel of item.found.panels) {
        const drawn =
          panel.kind === 'bars'
            ? panel.bars.flatMap((bar) => [bar.display, bar.base ?? ''])
            : panel.row.segments.flatMap((part) => [
                part.display,
                part.share ?? '',
                panel.row.total.display,
              ]);
        for (const value of [...drawn, panel.note ?? ''].filter(Boolean))
          expect(cells, `${item.id}: ${panel.title}`).toContain(value);
      }
    }
  });
});

describe('study cards: every number and sentence from facts.md', () => {
  it('show only numbers that are in the facts.md sections the card names', () => {
    for (const item of CARDS) {
      const sources = item.facts.map(section).join('\n');
      for (const text of shown(item).filter((text) => !text.startsWith('Scale: '))) {
        for (const number of numbersIn(text))
          expect(inFacts(number, sources), `${item.id}: "${number}" in "${text}"`).toBe(true);
      }
    }
  });

  it('print each value as it is drawn, from zero, on a scale that holds it', () => {
    for (const item of CARDS) {
      for (const panel of item.found.panels) {
        if (panel.kind === 'split') {
          const sum = panel.row.segments.reduce((total, part) => total + part.value, 0);
          expect(sum, panel.title).toBe(panel.row.total.value);
          for (const part of panel.row.segments) {
            expect(Number(part.display), panel.title).toBe(part.value);
            if (part.share) {
              const digits = part.share.includes('.') ? 1 : 0;
              expect(part.share).toBe(
                `(${((part.value / panel.row.total.value) * 100).toFixed(digits)}%)`,
              );
            }
          }
          continue;
        }
        expect(panel.max, panel.title).toBeGreaterThan(0);
        for (const bar of panel.bars) {
          expect(bar.value, `${panel.title}: ${bar.label}`).toBeGreaterThanOrEqual(0);
          expect(bar.value, `${panel.title}: ${bar.label}`).toBeLessThanOrEqual(panel.max);
          expect(Number(bar.display.replace(/[%s ]/g, '')), `${panel.title}: ${bar.label}`).toBe(
            bar.value,
          );
        }
      }
    }
  });

  it('draw the series the site’s other figures hold, with the same numbers', () => {
    const study2 = card('study2').found.panels;
    STUDY2_SOURCES.metrics.forEach((metric, index) => {
      const panel = study2[index]!;
      expect(panel.kind === 'bars' && panel.title).toBe(metric.label);
      if (panel.kind !== 'bars') return;
      expect(panel.bars.map((bar) => bar.display)).toEqual(metric.values.map((v) => v.display));
      expect(panel.bars.map((bar) => bar.label)).toEqual([...STUDY2_SOURCES.series]);
      expect(panel.note).toBe(metric.note);
    });
    expect(study2[3]!.kind === 'split' && study2[3]!.row).toBe(GROUNDING[0]);
    const study1 = card('study1').found.panels;
    expect(study1[3]!.kind === 'split' && study1[3]!.row).toBe(GROUNDING[1]);
    const knowledge = study1[1]!;
    expect(knowledge.kind === 'bars' && knowledge.bars.map((bar) => bar.base)).toEqual(
      STUDY1_KNOWLEDGE.map(
        (row) => `${row.segments[0]!.display} of ${row.total.display} ${row.total.unit}`,
      ),
    );
  });

  // Each sentence of the cards, whole, beside the facts.md text it says (as learners-teachers.test.ts
  // does for the research overview): numbers alone would not catch a changed meaning.
  it('keep each sentence with the study and the meaning facts.md gives it', () => {
    const [study1, study2, hands, ar, pair] = CARDS as [
      StudyCard,
      StudyCard,
      StudyCard,
      StudyCard,
      StudyCard,
    ];
    const pinned: Array<[inFacts: RegExp, copy: string, inCopy: RegExp]> = [
      // Study 1
      [
        /Dissertation Study 1 \(2026\), secondary analysis/,
        study1.where,
        /^Dissertation Study 1 \(2026\), secondary analysis$/,
      ],
      [
        /Study 1 asks what an LLM tutor finds out by asking students about their interests/,
        study1.question,
        /^What does an LLM tutor find out by asking students about their interests\?$/,
      ],
      [
        /existing transcripts of 35 college students tutored by an interest-based LLM tutor \(Dr\. Abhishek Kulkarni's dataset\)/,
        study1.design,
        /^Existing transcripts of 35 college students tutored by an interest-based LLM tutor \(Dr\. Abhishek Kulkarni’s dataset\)\./,
      ],
      [
        /each student met an interest-based and a generic tutor/,
        study1.design,
        /Each student met an interest-based and a generic tutor\.$/,
      ],
      [
        /interest information unit \(IIU\): one distinct fact stated about an interest beyond its name/,
        study1.measured,
        /^Interest information units: each distinct fact stated about an interest beyond its name/,
      ],
      [
        /four categories \(affect, function, knowledge, engagement\)/,
        study1.measured,
        /coded as affect, function, knowledge or engagement\./,
      ],
      [
        /of the 57 units the tutor asserted about participants' interests, 34 \(59\.6%\) were inferred and 23 \(40\.4%\) grounded in something the participant had said/,
        study1.measured,
        /whether what the tutor asserted about a student’s interest was grounded in something the student had said, or inferred\.$/,
      ],
      [
        /Every participant named an interest\. The reply to the tutor's opening question had a mean of 2\.5 units, and 29% of participants said nothing beyond the interest's name/,
        study1.found.lead!,
        /^Every participant named an interest\. The reply to the tutor’s opening question had a mean of 2\.5 units\.$/,
      ],
      [
        /29% of participants said nothing beyond the interest's name/,
        (study1.found.panels[0] as { title: string }).title,
        /^Said nothing beyond the interest’s name$/,
      ],
      [
        /Knowledge of the interest's domain was 10% of the units in that reply \(9 of 86\) but 88% of the units participants added later/,
        (study1.found.panels[1] as { title: string }).title,
        /^Units that were knowledge of the interest’s domain$/,
      ],
      [
        /12 of the 35 participants' disclosures placed the interest in an individual \(later\) phase/,
        (study1.found.panels[2] as { title: string }).title,
        /^Disclosures that placed the interest in an individual \(later\) phase$/,
      ],
      // Study 2
      [
        /Rao, Huang, Kulkarni, Ragan, Chu\..{0,200}IEEE ICALT 2026 \(dissertation Study 2\)/,
        study2.where,
        /^IEEE ICALT 2026, full paper \(dissertation Study 2\)$/,
      ],
      [/IEEE ICALT 2026\. Full paper\./, study2.where, /full paper/],
      [
        /Study 2 asks how accurately an LLM reads those interests from students' browsing history and social media posts/,
        study2.question,
        /^How accurately does an LLM read students’ interests from their browsing history and social media posts\?$/,
      ],
      [
        /Within-subjects; each participant gave both samples, in random order/,
        study2.design,
        /^Within-subjects: each participant gave both samples, in random order\./,
      ],
      [
        /77 initial participants, 32 retained after data-quality screening\. An LLM extracted interests, with explanations, from each student's samples of browsing history and social-media posts; students confirmed or rejected each/,
        study2.design,
        /77 initial participants, 32 retained after data-quality screening\. An LLM extracted interests, with explanations, from each sample, and students confirmed or rejected each one\.$/,
      ],
      [
        /Browsing history had higher precision: 69\.8% confirmed vs\. 56\.3% for posts .{0,80}overlapped more with self-report \(Jaccard \.44 vs\. \.24\)/,
        study2.measured,
        /^Precision \(the share of extracted interests students confirmed\), overlap with each student’s self-reported list \(Jaccard\)/,
      ],
      [/with a self-reported list as the baseline/, study2.measured, /self-reported list/],
      [
        /Unit-level check of every claim a model made about a student: is it grounded in the student's own material, or inferred\?/,
        study2.measured,
        /whether each unit in the LLM’s explanations was grounded in the student’s own material or inferred\.$/,
      ],
      [
        /Browsing history had higher precision/,
        study2.found.lead!,
        /^Browsing history had higher precision;/,
      ],
      [
        /Posts' explanations carried more grounded information per confirmed interest/,
        study2.found.lead!,
        /posts’ explanations carried more grounded information per confirmed interest\.$/,
      ],
      [
        /the 384 explanations contained 1,130 units/,
        (study2.found.panels[3] as { title: string }).title,
        /^Units in the LLM’s 384 explanations$/,
      ],
      // Hands as Narrators
      [/Hands as Narrators \(ICIDS 2026, full paper\)/, hands.where, /^ICIDS 2026, full paper$/],
      [
        /"Hands as Narrators: what happens when a storyteller returns to their own recording\? \(ICIDS 2026\)"/,
        hands.question,
        /^What happens when a storyteller returns to their own recording\?$/,
      ],
      [
        /a two-part online study via Zoom with 24 university participants, its two sessions about a week apart/,
        hands.design,
        /^A two-part online study via Zoom with 24 university participants, its two sessions about a week apart\./,
      ],
      [
        /each participant created a short story and recorded it as a hand enactment/,
        hands.design,
        /Each participant created a short story and recorded it as a hand enactment/,
      ],
      [
        /a web platform played their own enactment video on one side of the screen and a free-text writing pane on the other/,
        hands.design,
        /their own enactment video on one side of the screen and a writing pane on the other\.$/,
      ],
      [
        /every transport action and keystroke was time-stamped and logged alongside a gaze stream that WebGazer\.js infers from the webcam/,
        hands.measured,
        /^Every play, pause, drag and keystroke, time-stamped and logged alongside a gaze stream that WebGazer\.js infers from the webcam\./,
      ],
      [
        /the researchers coded the episodes by hand, from repeated viewing of the screen recordings/,
        hands.measured,
        /The researchers coded each return to the recording by hand from the screen recordings;/,
      ],
      [
        /was double-coded by two coders \(Cohen's κ = \.87\)/,
        hands.measured,
        /two coders double-coded its reason \(Cohen’s κ = \.87\)\.$/,
      ],
      [
        /"roughly a quarter of total writing time"/,
        hands.found.lead!,
        /^Returning to the recording took roughly a quarter of total writing time\.$/,
      ],
      [
        /sustained reuptake took 210\.6 s per participant \(SD 14\.7\) of 838\.5 s of writing/,
        (hands.found.panels[0] as { title: string }).title,
        /^Writing time per participant, on average$/,
      ],
      [
        /on average 11\.9 sustained episodes per participant .{0,60}and 4\.7 cursory ones/,
        (hands.found.panels[1] as { title: string }).title,
        /^Returns to the recording per participant, on average$/,
      ],
      [
        /285 sustained and 112 cursory episodes in all, 397/,
        (hands.found.panels[3] as { title: string }).title,
        /^Reasons, of 397 episodes$/,
      ],
      [
        /Recurrent, 13 of 24 .{0,200}Concurrent, 7 of 24 .{0,200}Holistic, 2 of 24 .{0,200}Specific, 2 of 24/,
        (hands.found.panels[2] as { title: string }).title,
        /^Strategies, of 24 participants$/,
      ],
      [
        /forgot details 249 \(62\.7%\).{0,200}organize connections 55.{0,300}confirm completion 49.{0,200}improve quality 37.{0,200}distraction 7/,
        JSON.stringify(hands.found.panels[3]),
        /Forgot details.*249.*62\.7%.*Organize connections.*55.*Confirm completion.*49.*Improve quality.*37.*Distraction.*"7"/,
      ],
      [
        /with 24 participants the numbers are a descriptive map, not population estimates/,
        hands.caveats[1]!,
        /^With 24 participants the numbers are a descriptive map, not population estimates\.$/,
      ],
      [
        /Writing time varied widely, so the quarter describes the average session, not every participant/,
        hands.caveats[2]!,
        /^Writing time varied widely, so the quarter describes the average session, not every participant\.$/,
      ],
      [
        /story quality was not measured, and returning to the recording may be productive engagement rather than friction/,
        hands.caveats[3]!,
        /^Story quality was not measured, and returning to the recording may be productive engagement rather than friction\.$/,
      ],
      // AR smart glasses
      [
        /IEEE VR 2020, workshop paper and poster/,
        ar.where,
        /^IEEE VR 2020, workshop paper and poster$/,
      ],
      [
        /Investigating the Necessity of Meaningful Context Anchoring in Augmented Reality Smart Glasses Interaction for Everyday Learning/,
        ar.question,
        /^Is meaningful context anchoring necessary in AR smart-glasses interaction for everyday learning\?$/,
      ],
      [
        /Latin-square within-subjects study, N = 25/,
        ar.design,
        /^A Latin-square, within-subjects study, 25 participants analyzed of 30:/,
      ],
      [
        /Within-subjects, counterbalanced \| 25 analyzed of 30 \| Object-triggered vs\. speech-triggered learning app on smart glasses \| Paired t-tests/,
        ar.design + ar.measured,
        /an object-triggered and a speech-triggered learning app on smart glasses\..*compared with paired t-tests\.$/,
      ],
      [
        /speech-triggered display produced better learning and task scores .{0,120}object-anchored display produced higher immersion and usability/,
        ar.found.text!.join(' '),
        /^The speech-triggered display produced better learning and task scores\. The object-anchored display produced higher immersion and usability\.$/,
      ],
      [
        /The older studies show their design only; results appear only where this file already has them/,
        ar.caveats[0]!,
        /^An older study: this site shows its design and the direction of its results, not its scores\.$/,
      ],
      // PairAudit
      [
        /Status, exactly: "Working paper and local evaluation suite, Dec 2026"/,
        pair.where,
        /^Working paper and local evaluation suite, Dec 2026$/,
      ],
      [
        /a single-subject \(N = 1\) local telemetry archive, 2016–2026, processed on-device .{0,120}0 bytes uploaded\. - 285,991 timestamped events joined across 18 personal data streams/,
        pair.design,
        /^My own records, one person \(N = 1\): 285,991 timestamped events across 18 data streams, 2016–2026, processed on my computer, with nothing uploaded\./,
      ],
      [
        /Comparisons: within-subject placebos shifted in time by ±7 days, ±14 days and \+60 days/,
        pair.design,
        /Comparisons: placebos shifted in time by ±7, ±14 and \+60 days, and matched fall semesters before LLMs and in the AI era\.$/,
      ],
      [
        /2018–2022, before LLMs .{0,120}vs\. 2025–2026, the AI era/,
        pair.design,
        /before LLMs and in the AI era/,
      ],
      [
        /Within 30 minutes of an answer, 397 of 7,950 turns \(4\.99%, vs\. 0\.088% for the shifted placebo, 56\.8×\) were followed by validated same-topic transitions in four channels/,
        pair.measured,
        /^Same-topic moves in other channels within 30 minutes of an answer;/,
      ],
      [
        /Finding 2, splitting at the exact reply completion \(t_reply_done\)/,
        pair.measured,
        /switching away while a reply was still running, split at the moment it finished \(t_reply_done\);/,
      ],
      [/Finding 3, ten years of search/, pair.measured, /daily Google searches over ten years;/],
      [
        /Short prompts had a 4\.26× higher within-stratum rate of ungrounded inference/,
        pair.measured,
        /and ungrounded inference by prompt length\.$/,
      ],
      [
        /thumbs-up was 5 \(0\.09%\) and thumbs-down 0 \(0\.00%\)/,
        JSON.stringify(pair.found.panels[0]),
        /A thumbs-up.*0\.09%.*5 of 5,344 prompts outside teaching.*A thumbs-down.*0\.00%.*0 of 5,344 prompts outside teaching/,
      ],
      [
        /Split at t_reply_done, the in-flight rate rose monotonically, 9\.15×/,
        (pair.found.panels[1] as { note: string }).note,
        /^A monotonic rise: 9\.15×\.$/,
      ],
      [
        /below-median prompts \(n = 208\) carried 7\.21% \(15 of 208\) inferred personal claims without record support vs\. 1\.69% above the median \(4\.26×\), consistent with shorthand that relies on shared context/,
        (pair.found.panels[3] as { note: string }).note,
        /^Short prompts: 4\.26× higher, consistent with shorthand that relies on shared context\.$/,
      ],
      [
        /fell 44\.6% \(33\.0 → 18\.3 per day\)/,
        (pair.found.panels[2] as { note: string }).note,
        /^44\.6% fewer\.$/,
      ],
    ];
    for (const [factsText, copy, copyText] of pinned) {
      expect(factsText.test(FACTS_LINE), `facts.md: ${String(factsText)}`).toBe(true);
      expect(copy, String(copyText)).toMatch(copyText);
    }
    // PairAudit's caveat is the build page's own sentence, from facts.md §5.11.
    const page = plain(read('src', 'content', 'builds', 'pair-audit.mdx'));
    expect(page).toContain(
      "One person's records (N = 1), observed rather than set up as an experiment.",
    );
    expect(page).toContain(
      "Sessions about teaching were removed before counting, and nothing comes from anyone else's data.",
    );
    expect(FACTS_LINE).toContain('sessions about teaching were removed before counting');
    expect(pair.caveats[1]).toBe(
      'One person’s records, observed rather than set up as an experiment. Sessions about teaching were removed before counting, and nothing comes from anyone else’s data.',
    );
  });

  it('quote §5.2’s caveat, whole, wherever 44.7% or 59.6% appear, and draw inferred parts as inferred', () => {
    expect(FACTS_LINE).toContain(
      `"inferred" means the student's material doesn't show it, not that it is false — an inferred claim may still be true. The check compares claims with what the student provided; it does not test truth.`,
    );
    expect(plain(INFERRED_CAVEAT)).toBe(
      `"Inferred" means the student's material doesn't show it, not that it is false: an inferred claim may still be true. The check compares claims with what the student provided; it does not test truth.`,
    );
    let seen = 0;
    for (const item of CARDS) {
      const text = shown(item).join(' ');
      if (!/44\.7|59\.6/.test(text)) continue;
      seen++;
      expect(item.caveats, item.id).toContain(INFERRED_CAVEAT);
      for (const panel of item.found.panels) {
        if (panel.kind !== 'split') continue;
        expect(panel.row.segments.map((part) => part.kind).sort(), panel.title).toEqual([
          'grounded',
          'inferred',
        ]);
      }
    }
    expect(seen).toBe(2);
    // Bars never stand for grounded or inferred shares: those are always split panels.
    for (const item of CARDS)
      for (const panel of item.found.panels)
        if (panel.kind === 'bars')
          for (const bar of panel.bars)
            expect(bar.label, item.id).not.toMatch(/grounded|inferred/i);
  });
});

describe('study cards: what stays off them', () => {
  const all = CARDS.flatMap(shown).join('\n');

  it('use facts.md’s words for Study 1, never the plan’s or the retired framing', () => {
    expect(all).not.toMatch(/19\s*\/\s*65|19 of 65/);
    expect(all).not.toMatch(/name[- ]only/i);
    expect(all).not.toMatch(
      /\b18%|decision matrix|self-report(?: form)? missed|missed by (?:the )?self-report/i,
    );
    expect(shown(card('study1')).join(' ')).toContain('29%');
  });

  it('show none of IEEE VR 2020’s results (facts.md §5.10)', () => {
    const ar = shown(card('arGlasses')).join(' ');
    expect(card('arGlasses').found.panels).toEqual([]);
    expect(card('arGlasses').paper).toBeUndefined();
    for (const text of [ar, all]) {
      expect(text).not.toMatch(/52\.9|38\.9|5\.06|t\(24\)|17 of 25|\bquiz\b|prefer/i);
    }
  });

  it('keep §5.11’s rules on the PairAudit card', () => {
    const pair = card('pairAudit');
    const text = shown(pair).join('\n');
    expect(pair.where).toBe('Working paper and local evaluation suite, Dec 2026');
    expect(FACTS).toContain(
      'Status, exactly: "Working paper and local evaluation suite, Dec 2026"',
    );
    expect(text).not.toMatch(
      /\b(?:ICALT|CHI|IUI|CSCW|UIST|NeurIPS|ICML|ICLR|EMNLP|ACL|NAACL|ICIDS|DTRUE|IEEE|ACM|AAAI|arXiv)\b|under review|submitted|submission|accepted (?:at|to|by)|camera-ready|preprint/i,
    );
    expect(text).not.toMatch(/open[- ]source/i);
    expect(text).not.toMatch(/\blaws?\b|\bprov(?:e|es|ed|en|ing)\b|\bproof\b/i);
    // 44.7% and 59.6% stay with the dissertation's cards.
    expect(text).not.toMatch(/44\.7|59\.6/);
    expect(pair.paper).toBeUndefined();
  });

  it('say nothing about the class study (facts.md §5.9, content rule 12)', () => {
    expect(all).not.toMatch(
      /data-analysis-through-ai|class study|autoethnograph|data analysis through|course|teaching assistant/i,
    );
    for (const [what, pattern] of CLASS_STUDY_FORBIDDEN.filter(
      ([name]) => !['a head count', 'a person with a title'].includes(name),
    ))
      expect(all, what).not.toMatch(pattern);
  });

  it('have no markers, em dashes or words CLAUDE.md rules out', () => {
    for (const text of CARDS.flatMap(shown)) {
      expect(text).not.toMatch(/TODO|VERIFY|DRAFT/);
      expect(text).not.toContain('—');
      expect(text).not.toMatch(/\b(passionate|cutting-edge|leverage|innovative)\b/i);
    }
  });
});

describe('study cards: links', () => {
  const PUBLICATIONS = parseYaml(read('src', 'content', 'publications.yaml')) as Array<{
    id: string;
    factsNumber?: number;
    url?: string;
    verify?: boolean;
  }>;
  const SIX = section('6');

  it('link a paper only by the DOI facts.md §6 gives it', () => {
    const withPaper = CARDS.filter((item) => item.paper).map((item) => item.id);
    expect(withPaper).toEqual(['study-2', 'hands']);
    for (const item of CARDS) {
      if (!item.paper) continue;
      const pub = PUBLICATIONS.find((entry) => entry.id === item.paper);
      expect(pub, item.paper).toBeDefined();
      expect(pub!.verify ?? false).toBe(false);
      const doi = /^https:\/\/doi\.org\/(10\.\S+)$/.exec(pub!.url ?? '')?.[1];
      expect(doi, item.paper).toBeDefined();
      expect(SIX, item.paper).toContain(`DOI ${doi}`);
    }
  });

  it('link a related project that has a page, by its title', () => {
    for (const item of CARDS) {
      if (!item.related) continue;
      const { href, label } = item.related;
      const build = /^\/builds\/([a-z0-9-]+)\/$/.exec(href)?.[1];
      if (build) {
        const file = ['md', 'mdx']
          .map((ext) => join(ROOT, 'src', 'content', 'builds', `${build}.${ext}`))
          .find((path) => existsSync(path));
        expect(file, href).toBeDefined();
        const title = /^title: '?(.+?)'?$/m.exec(readFileSync(file!, 'utf8'))?.[1];
        expect(label, href).toBe(title);
      } else {
        expect(href).toBe('/demos/pair-audit/');
        expect(existsSync(join(ROOT, 'public', 'demos', 'pair-audit', 'index.html'))).toBe(true);
        expect(label).toBe('PairAudit sandbox');
      }
    }
    expect(card('study1').related).toBeUndefined();
  });

  it('link PairAudit’s six figures by their anchors and titles', () => {
    expect(card('pairAudit').figures).toEqual(
      PAIRAUDIT_FIGURES.map((figure, index) => ({
        href: `#figure-${figure.id}`,
        label: `Figure ${index + 1}. ${figure.title.en}`,
      })),
    );
    expect(card('pairAudit').figures).toHaveLength(6);
    for (const item of CARDS.filter((entry) => entry.id !== 'pair-audit'))
      expect(item.figures).toBeUndefined();
  });
});
