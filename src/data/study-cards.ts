// "Study at a glance" cards (D112, brief 06): one card at the top of each empirical study's
// section, drawn by src/components/figures/StudyCard.astro. Each says the study's question, its
// design, what it measured, what it found (small multiples: one panel per measure, each on its own
// scale from zero, every value printed on its bar), its caveats and three links (the paper's DOI,
// the card's own "Figure data" table, the related build), muted with "none yet" where nothing is
// behind a link. Every sentence and number comes from content/facts.md (the sections in `facts`);
// tests/unit/study-cards.test.ts checks them. Where a figure on the site already holds a series
// (src/data/figures.ts), the card draws it from there, so the numbers live in one place.
import { GROUNDING, STUDY2_SOURCES, type SplitRow } from './figures.ts';

/** The caveat every card with panels carries, word for word (brief 06). */
export const SCALE_CAVEAT = 'Each panel has its own scale, starting at zero.';

/** facts.md §5.2's caveat, wherever 44.7% appears (Jimmy's wording since Jan 1, 2027). */
export const INFERRED_CAVEAT =
  '“Inferred” means the explanation did not display supporting material from the student, not that the claim is false: an inferred claim may still be true. The check looks at what each explanation showed from the student; it does not test truth.';

/** a: solid, the first series; b: hatched, the second; base: muted, a baseline. */
export type BarTone = 'a' | 'b' | 'base';

export interface Bar {
  label: string;
  value: number;
  /** The value as printed at the bar's tip: one number. */
  display: string;
  /** What the value is out of, where facts.md says it, e.g. "249 of 397 episodes". */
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
  /** Full figures elsewhere on the page, by anchor. */
  figures?: readonly CardLink[];
}

const [browsing, posts] = STUDY2_SOURCES.series;
const [extractorUnits] = GROUNDING;

/**
 * facts.md §5.1, §5.10: Study 1 of the dissertation, the asking study. Its design only: its
 * results stay off the site until the tutoring-dialogue paper is out (Jimmy, Dec 15, 2026).
 */
const STUDY_1: StudyCard = {
  id: 'study-1',
  title: 'Study 1 at a glance',
  where: 'Dissertation Study 1 (2026), secondary analysis',
  facts: ['5.1', '5.10'],
  question: 'What does an LLM tutor find out by asking students about their interests?',
  design:
    'Existing transcripts of 35 college students tutored by an interest-based LLM tutor (Dr. Abhishek Kulkarni’s dataset). Each student met an interest-based and a generic tutor.',
  measured:
    'Interest information units: each distinct fact stated about an interest beyond its name, coded as affect, function, knowledge or engagement.',
  found: {
    panels: [],
    text: ['Its results come with the tutoring-dialogue paper, in preparation.'],
  },
  caveats: [
    'A secondary analysis of a colleague’s experiment: what students disclosed was not assigned, so the study reports associations, not effects.',
  ],
  // The dissertation has no open full text to link yet (facts.md §5.1; Jimmy, Jan 1, 2027), so
  // the card's Paper is muted. Study 1 has no build page of its own.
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
      {
        kind: 'split',
        title: 'Units in the LLM’s 384 explanations',
        row: extractorUnits!,
        // The card's Paper link opens the conference paper, which has no such count (D123).
        note: 'From the dissertation (Section 6.6.2, p. 123); the ICALT 2026 paper doesn’t give this count. One person sorted the units, with no second reader to compare against.',
      },
    ],
  },
  caveats: [SCALE_CAVEAT, INFERRED_CAVEAT],
  // Precision as Table I of the ICALT paper prints it, 70.0% vs. 56.0% (Jimmy, Dec 17, 2026;
  // facts.md §5.1).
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

export const STUDY_CARDS = {
  study1: STUDY_1,
  study2: STUDY_2,
  hands: HANDS,
  arGlasses: AR_GLASSES,
} as const satisfies Record<string, StudyCard>;

/** The pages the cards are on, in the order of `STUDY_CARDS` within each. */
export const CARD_PAGES: Readonly<Record<string, readonly StudyCard[]>> = {
  '/research/interest-identification/': [STUDY_1, STUDY_2],
  '/research/embodied-learning/': [HANDS, AR_GLASSES],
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
