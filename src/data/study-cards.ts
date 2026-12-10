// "Study at a glance" cards (D112, brief 06): one card at the top of each empirical study's
// section, drawn by src/components/figures/StudyCard.astro. Each says the study's question, its
// design, what it measured, what it found (small multiples: one panel per measure, each on its own
// scale from zero, every value printed on its bar), its caveats and three links (the paper's DOI,
// the card's own "Figure data" table, the related build), muted with "none yet" where nothing is
// behind a link. Every sentence and number comes from content/facts.md (the sections in `facts`);
// tests/unit/study-cards.test.ts checks them. Where a figure on the site already holds a series
// (src/data/figures.ts), the card draws it from there, so the numbers live in one place.
import { GROUNDING, STUDY1_KNOWLEDGE, STUDY2_SOURCES, type SplitRow } from './figures.ts';
import { PAIRAUDIT_FIGURES } from './pair-audit-figures.ts';

/** The caveat every card with panels carries, word for word (brief 06). */
export const SCALE_CAVEAT = 'Each panel has its own scale, starting at zero.';

/** facts.md §5.2's caveat, wherever 44.7% or 59.6% appear (also §5.11's rule). */
export const INFERRED_CAVEAT =
  '“Inferred” means the student’s material doesn’t show it, not that it is false: an inferred claim may still be true. The check compares claims with what the student provided; it does not test truth.';

/** a: solid, the first series; b: hatched, the second; base: muted, a placebo. */
export type BarTone = 'a' | 'b' | 'base';

export interface Bar {
  label: string;
  value: number;
  /** The value as printed at the bar's tip: one number. */
  display: string;
  /** What the value is out of, where facts.md says it, e.g. "9 of 86 units". */
  base?: string;
  tone?: BarTone;
}

export interface BarsPanel {
  kind: 'bars';
  title: string;
  /** The scale's upper end; every bar starts at zero. */
  max: number;
  /** Written after the scale's ends in the panel's caption, e.g. "%" or " s". */
  unit: string;
  bars: Bar[];
  note?: string;
}

/** One whole split into grounded and inferred parts (the site's convention, D30). */
export interface SplitPanel {
  kind: 'split';
  title: string;
  row: SplitRow;
  note?: string;
}

export type Panel = BarsPanel | SplitPanel;

export interface CardLink {
  href: string;
  label: string;
}

export interface StudyCard {
  /** The card's section is `glance-<id>`, its table `glance-<id>-data`. */
  id: string;
  title: string;
  /** Where the study appeared, or its status, under the title. */
  where: string;
  /** facts.md sections every number and sentence of the card comes from. */
  facts: readonly string[];
  question: string;
  design: string;
  measured: string;
  found: {
    /** A plain sentence before the panels. */
    lead?: string;
    panels: readonly Panel[];
    /** Findings in words, for a study whose numbers stay off the site. */
    text?: readonly string[];
  };
  caveats: readonly string[];
  /** A publication id in src/content/publications.yaml; the card links its DOI. */
  paper?: string;
  /** The build page (or demo) the study goes with. */
  related?: CardLink;
  /** Full figures elsewhere on the page, by anchor (PairAudit's six). */
  figures?: readonly CardLink[];
}

const [browsing, posts] = STUDY2_SOURCES.series;
const [extractorUnits, tutorUnits] = GROUNDING;

/** facts.md §5.1, §5.2, §5.10: Study 1 of the dissertation, the asking study. */
const STUDY_1: StudyCard = {
  id: 'study-1',
  title: 'Study 1 at a glance',
  where: 'Dissertation Study 1 (2026), secondary analysis',
  facts: ['5.1', '5.2', '5.10'],
  question: 'What does an LLM tutor find out by asking students about their interests?',
  design:
    'Existing transcripts of 35 college students tutored by an interest-based LLM tutor (Dr. Abhishek Kulkarni’s dataset). Each student met an interest-based and a generic tutor.',
  measured:
    'Interest information units: each distinct fact stated about an interest beyond its name, coded as affect, function, knowledge or engagement. And, unit by unit, whether what the tutor asserted about a student’s interest was grounded in something the student had said, or inferred.',
  found: {
    lead: 'Every participant named an interest. The reply to the tutor’s opening question had a mean of 2.5 units.',
    panels: [
      {
        kind: 'bars',
        title: 'Said nothing beyond the interest’s name',
        max: 100,
        unit: '%',
        bars: [{ label: 'Of 35 participants', value: 29, display: '29%' }],
      },
      {
        kind: 'bars',
        title: 'Units that were knowledge of the interest’s domain',
        max: 100,
        unit: '%',
        bars: STUDY1_KNOWLEDGE.map((row, index) => {
          const part = row.segments[0]!;
          const share = part.share!.replace(/[()]/g, '');
          return {
            label: row.label,
            value: Number(share.replace('%', '')),
            display: share,
            base: `${part.display} of ${row.total.display} ${row.total.unit}`,
            tone: index === 0 ? 'a' : 'b',
          };
        }),
      },
      {
        kind: 'bars',
        title: 'Disclosures that placed the interest in an individual (later) phase',
        max: 35,
        unit: ' participants',
        bars: [{ label: 'Of 35 participants', value: 12, display: '12' }],
      },
      {
        kind: 'split',
        title: 'What the tutor asserted about students’ interests',
        row: tutorUnits!,
      },
    ],
  },
  caveats: [SCALE_CAVEAT, INFERRED_CAVEAT],
  // TODO(jimmy): the UF Digital Collections link once the dissertation is released (facts.md
  // §5.1); until then the card's Paper is muted. Study 1 has no build page of its own.
};

/** facts.md §5.1, §5.2, §5.10: Study 2 of the dissertation, the records study (IEEE ICALT 2026). */
const STUDY_2: StudyCard = {
  id: 'study-2',
  title: 'Study 2 at a glance',
  where: 'IEEE ICALT 2026, full paper (dissertation Study 2)',
  facts: ['5.1', '5.2', '5.10'],
  question:
    'How accurately does an LLM read students’ interests from their browsing history and social media posts?',
  design:
    'Within-subjects: each participant gave both samples, in random order. 77 initial participants, 32 retained after data-quality screening. An LLM extracted interests, with explanations, from each sample, and students confirmed or rejected each one.',
  measured:
    'Precision (the share of extracted interests students confirmed), overlap with each student’s self-reported list (Jaccard), grounded units per confirmed interest, and whether each unit in the LLM’s explanations was grounded in the student’s own material or inferred.',
  found: {
    lead: 'Browsing history had higher precision; posts’ explanations carried more grounded information per confirmed interest.',
    panels: [
      ...STUDY2_SOURCES.metrics.map((metric, index): BarsPanel => ({
        kind: 'bars',
        title: metric.label,
        max: metric.max,
        unit: ['%', '', ' units'][index]!,
        bars: metric.values.map((datum, series) => ({
          label: series === 0 ? browsing : posts,
          value: datum.value,
          display: datum.display,
          tone: series === 0 ? 'a' : 'b',
        })),
        ...(metric.note ? { note: metric.note } : {}),
      })),
      { kind: 'split', title: 'Units in the LLM’s 384 explanations', row: extractorUnits! },
    ],
  },
  caveats: [SCALE_CAVEAT, INFERRED_CAVEAT],
  // TODO(jimmy): the paper's own Table I prints precision 70.0% vs. 56.0%, the dissertation
  // 69.8% vs. 56.3% (facts.md §6, `TODO(jimmy)` [2]); the card shows the dissertation's.
  paper: 'icalt-2026-interest-extraction',
  related: {
    href: '/builds/interest-extraction-pipeline/',
    label: 'LLM interest-extraction pipeline',
  },
};

/** facts.md §5.4 (the paper's own numbers) and §6 [1]: Hands as Narrators, ICIDS 2026. */
const HANDS: StudyCard = {
  id: 'hands',
  title: 'Hands as Narrators at a glance',
  where: 'ICIDS 2026, full paper',
  facts: ['5.4', '6'],
  // The question is the title of Jimmy's video of the paper (facts.md §6 "Videos").
  question: 'What happens when a storyteller returns to their own recording?',
  design:
    'A two-part online study via Zoom with 24 university participants, its two sessions about a week apart. Each participant created a short story and recorded it as a hand enactment, then wrote it with their own enactment video on one side of the screen and a writing pane on the other.',
  measured:
    'Every play, pause, drag and keystroke, time-stamped and logged alongside a gaze stream that WebGazer.js infers from the webcam. The researchers coded each return to the recording by hand from the screen recordings; two coders double-coded its reason (Cohen’s κ = .87).',
  found: {
    lead: 'Returning to the recording took roughly a quarter of total writing time.',
    panels: [
      {
        kind: 'bars',
        title: 'Writing time per participant, on average',
        max: 838.5,
        unit: ' s',
        bars: [
          { label: 'All writing', value: 838.5, display: '838.5 s', tone: 'b' },
          {
            label: 'Returning to the recording, longer than a second',
            value: 210.6,
            display: '210.6 s',
          },
        ],
      },
      {
        kind: 'bars',
        title: 'Returns to the recording per participant, on average',
        max: 12,
        unit: '',
        bars: [
          {
            label: 'Longer than a second',
            value: 11.9,
            display: '11.9',
            base: '285 episodes in all',
          },
          {
            label: 'A second or less',
            value: 4.7,
            display: '4.7',
            base: '112 episodes in all',
            tone: 'b',
          },
        ],
      },
      {
        kind: 'bars',
        title: 'Strategies, of 24 participants',
        max: 24,
        unit: ' participants',
        bars: [
          { label: 'Recurrent', value: 13, display: '13' },
          { label: 'Concurrent', value: 7, display: '7' },
          { label: 'Holistic', value: 2, display: '2' },
          { label: 'Specific', value: 2, display: '2' },
        ],
      },
      {
        kind: 'bars',
        title: 'Reasons, of 397 episodes',
        max: 397,
        unit: ' episodes',
        bars: [
          { label: 'Forgot details', value: 249, display: '249', base: '62.7%' },
          { label: 'Organize connections', value: 55, display: '55' },
          { label: 'Confirm completion', value: 49, display: '49' },
          { label: 'Improve quality', value: 37, display: '37' },
          { label: 'Distraction', value: 7, display: '7' },
        ],
      },
    ],
  },
  caveats: [
    SCALE_CAVEAT,
    'With 24 participants the numbers are a descriptive map, not population estimates.',
    'Writing time varied widely, so the quarter describes the average session, not every participant.',
    'Story quality was not measured, and returning to the recording may be productive engagement rather than friction.',
  ],
  paper: 'icids-2026-hands-as-narrators',
  related: { href: '/builds/gaze-log-platform/', label: 'Gaze and interaction-log study platform' },
};

/**
 * facts.md §5.4, §5.10 and §6 [12]: the AR smart-glasses study, IEEE VR 2020. Its results (the
 * quiz scores and the preference count) stay off the site (§5.10), so the card draws no chart and
 * says in words only what §5.4 says and the page already showed.
 * TODO(jimmy): which app scored 52.9 on the quiz, and which 38.9 (facts.md §5.10)? Until then
 * the card keeps §5.4's direction and no numbers.
 */
const AR_GLASSES: StudyCard = {
  id: 'ar-glasses',
  title: 'AR smart glasses at a glance',
  where: 'IEEE VR 2020, workshop paper and poster',
  facts: ['5.4', '5.10', '6'],
  // D111's question for the build's passport, from the paper's title (facts.md §6 [12]).
  // TODO(jimmy): confirm the question.
  question:
    'Is meaningful context anchoring necessary in AR smart-glasses interaction for everyday learning?',
  design:
    'A Latin-square, within-subjects study, 25 participants analyzed of 30: an object-triggered and a speech-triggered learning app on smart glasses.',
  measured: 'Learning and task scores, immersion and usability, compared with paired t-tests.',
  found: {
    panels: [],
    text: [
      'The speech-triggered display produced better learning and task scores.',
      'The object-anchored display produced higher immersion and usability.',
    ],
  },
  caveats: [
    'An older study: this site shows its design and the direction of its results, not its scores.',
  ],
  // TODO(jimmy): which of the paper's two IEEE records to link (facts.md §6 [12]); until then
  // the card's Paper is muted.
  related: { href: '/builds/ar-smart-glasses/', label: 'AR smart-glasses apps' },
};

/**
 * facts.md §5.11: PairAudit, with its rules: the status word for word, no conference or journal
 * and no submission status, not called open source, "rise", "curve" and "consistent with".
 */
const PAIR_AUDIT: StudyCard = {
  id: 'pair-audit',
  title: 'PairAudit at a glance',
  where: 'Working paper and local evaluation suite, Dec 2026',
  facts: ['5.11'],
  // TODO(jimmy): confirm the question (the build page's summary says it joins the chat logs with
  // my records "to see what the chat log alone misses"; facts.md §5.11 has no question of its own).
  question: 'What does an AI chat log alone miss that my other records show?',
  design:
    'My own records, one person (N = 1): 285,991 timestamped events across 18 data streams, 2016–2026, processed on my computer, with nothing uploaded. Comparisons: placebos shifted in time by ±7, ±14 and +60 days, and matched fall semesters before LLMs and in the AI era.',
  measured:
    'Same-topic moves in other channels within 30 minutes of an answer; switching away while a reply was still running, split at the moment it finished (t_reply_done); daily Google searches over ten years; and ungrounded inference by prompt length.',
  found: {
    panels: [
      {
        kind: 'bars',
        title: 'After an answer',
        max: 5,
        unit: '%',
        bars: [
          {
            label: 'A same-topic move in four other channels, within 30 minutes',
            value: 4.99,
            display: '4.99%',
            base: '397 of 7,950 turns',
          },
          {
            label: 'The same, at times shifted by 7 and 14 days (placebo)',
            value: 0.088,
            display: '0.088%',
            tone: 'base',
          },
          {
            label: 'A thumbs-up',
            value: 0.09,
            display: '0.09%',
            base: '5 of 5,344 prompts outside teaching',
            tone: 'b',
          },
          {
            label: 'A thumbs-down',
            value: 0,
            display: '0.00%',
            base: '0 of 5,344 prompts outside teaching',
            tone: 'b',
          },
        ],
        note: 'Moves in other channels: 56.8× the placebo.',
      },
      {
        kind: 'bars',
        title: 'Switching away while a reply was still running, by tool calls',
        max: 6,
        unit: '%',
        bars: [
          { label: '0 tool calls', value: 0.57, display: '0.57%', base: '3 of 529 turns' },
          { label: '1–3 tool calls', value: 0.83, display: '0.83%', base: '5 of 599 turns' },
          { label: '4–9 tool calls', value: 1.4, display: '1.40%', base: '7 of 501 turns' },
          { label: '10+ tool calls', value: 5.19, display: '5.19%', base: '41 of 790 turns' },
        ],
        note: 'A monotonic rise: 9.15×.',
      },
      {
        kind: 'bars',
        title: 'Google searches per day, matched fall semesters',
        max: 35,
        unit: '',
        bars: [
          { label: '2018–2022, before LLMs', value: 33, display: '33.0' },
          { label: '2025–2026, the AI era', value: 18.3, display: '18.3', tone: 'b' },
        ],
        note: '44.6% fewer.',
      },
      {
        kind: 'bars',
        title: 'Ungrounded inference, within the same strata',
        max: 8,
        unit: '%',
        bars: [
          {
            label: 'Prompts below the median length',
            value: 7.21,
            display: '7.21%',
            base: '15 of 208',
          },
          { label: 'Prompts above the median', value: 1.69, display: '1.69%', tone: 'b' },
        ],
        note: 'Short prompts: 4.26× higher, consistent with shorthand that relies on shared context.',
      },
    ],
  },
  caveats: [
    SCALE_CAVEAT,
    'One person’s records, observed rather than set up as an experiment. Sessions about teaching were removed before counting, and nothing comes from anyone else’s data.',
  ],
  // TODO(jimmy): the working paper has no public copy yet, so the card's Paper is muted.
  related: { href: '/demos/pair-audit/', label: 'PairAudit sandbox' },
  figures: PAIRAUDIT_FIGURES.map((figure, index) => ({
    href: `#figure-${figure.id}`,
    label: `Figure ${index + 1}. ${figure.title.en}`,
  })),
};

export const STUDY_CARDS = {
  study1: STUDY_1,
  study2: STUDY_2,
  hands: HANDS,
  arGlasses: AR_GLASSES,
  pairAudit: PAIR_AUDIT,
} as const satisfies Record<string, StudyCard>;

/** The pages the cards are on, in the order of `STUDY_CARDS` within each. */
export const CARD_PAGES: Readonly<Record<string, readonly StudyCard[]>> = {
  '/research/interest-identification/': [STUDY_1, STUDY_2],
  '/research/embodied-learning/': [HANDS, AR_GLASSES],
  '/builds/pair-audit/': [PAIR_AUDIT],
};

/** The scale caption under a bar panel: "Scale: 0 to 100%". */
export function scaleCaption(panel: BarsPanel): string {
  return `Scale: 0 to ${panel.max.toLocaleString('en-US')}${panel.unit}`;
}

export interface FigureData {
  head: readonly string[];
  /** One group per panel: its title, a row per bar or part (label, value, detail), its note. */
  groups: ReadonlyArray<{
    title: string;
    rows: ReadonlyArray<readonly [label: string, value: string, detail: string]>;
    note?: string;
  }>;
}

/** The card's "Figure data" table: every number its panels draw, with its count or base. */
export function figureData(card: StudyCard): FigureData {
  return {
    head: ['Bar', 'Value', 'Detail'],
    groups: card.found.panels.map((panel) => ({
      title: panel.title,
      rows:
        panel.kind === 'bars'
          ? panel.bars.map((bar) => [bar.label, bar.display, bar.base ?? ''] as const)
          : panel.row.segments.map(
              (part) =>
                [
                  part.label,
                  [part.display, part.share].filter(Boolean).join(' '),
                  `of ${panel.row.total.display} ${panel.row.total.unit}`,
                ] as const,
            ),
      ...(panel.note ? { note: panel.note } : {}),
    })),
  };
}
