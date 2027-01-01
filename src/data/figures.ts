// Numbers behind the figures on the research pages, transcribed from content/facts.md (section
// noted on each block). `display` is the text the figure shows; tests/unit/figures.test.ts checks
// that every display string appears in facts.md and that the parts add up.

import type { CareSketchId } from './care-sketches.ts';

export interface Datum {
  value: number;
  display: string;
}

export interface Metric {
  label: string;
  /** Upper end of the bar scale; bars always start at zero. */
  max: number;
  /** One value per series, in series order. */
  values: Datum[];
  note?: string;
}

export type SegmentKind = 'grounded' | 'inferred' | 'focus' | 'rest';

export interface Segment extends Datum {
  /** Empty when facts.md doesn't state the count (the bar still shows the remainder). */
  display: string;
  label: string;
  kind: SegmentKind;
  /** Shown after the label, e.g. "(44.7%)", only where facts.md states the share. */
  share?: string;
}

export interface SplitRow {
  label: string;
  total: Datum & { unit: string };
  segments: Segment[];
}

export interface Stat {
  value: string;
  label: string;
}

/** facts.md §5.1, Study 2 (IEEE ICALT 2026): browsing history vs. social-media posts. */
export const STUDY2_SOURCES = {
  facts: '5.1',
  series: ['Browsing history', 'Social-media posts'],
  metrics: [
    {
      label: 'Interests students confirmed (precision)',
      max: 100,
      values: [
        { value: 70.0, display: '70.0%' },
        { value: 56.0, display: '56.0%' },
      ],
      note: 'Mean per student, as the paper’s Table I prints it (SD = 18.7 and 18.4).',
    },
    {
      label: 'Overlap with what students reported themselves (Jaccard)',
      max: 1,
      values: [
        { value: 0.44, display: '.44' },
        { value: 0.24, display: '.24' },
      ],
    },
    {
      label: 'Grounded units in the LLM’s explanations, per confirmed interest',
      max: 2.5,
      values: [
        { value: 1.58, display: '1.58' },
        { value: 2.14, display: '2.14' },
      ],
      note: 'p = .023',
    },
  ] satisfies Metric[],
} as const;

/** facts.md §5.1, Study 2: who took part and what the two sources added together. */
export const STUDY2_STATS: Stat[] = [
  { value: '77 → 32', label: 'participants, before and after data-quality screening' },
  { value: '.31', label: 'overlap between the two sources (Jaccard)' },
  {
    value: '38.2%',
    label:
      'of each student’s validated interests, on average: confirmed interests the two sources added that were missing from the self-report form',
  },
];

/**
 * facts.md §5.2: grounded vs. inferred units in what the model asserted about students, in the
 * dissertation's records study (Study 2). Printed in the dissertation only, p. 123 (D123).
 */
export const GROUNDING: SplitRow[] = [
  {
    label: 'Dissertation, Study 2: 384 explanations',
    total: { value: 1130, display: '1,130', unit: 'units' },
    segments: [
      { value: 625, display: '625', label: 'grounded', kind: 'grounded' },
      { value: 505, display: '505', label: 'inferred', kind: 'inferred', share: '(44.7%)' },
    ],
  },
];

/**
 * facts.md §5.3: the simulated replay, with the conditions the DTRUE 2026 abstract gives (D86).
 * The first confirmation and the counts come from the run with simulated phone barometers; with
 * official stations alone, as in a zero-install deployment, the replay gave one confirmed cell.
 */
export const CSUDT_REPLAY = {
  facts: '5.3',
  hours: 30,
  /** Neighborhoods with simulated phone barometers. */
  neighborhoods: 14,
  firstConfirmation: { value: 10.8, display: '10.8' },
  byHour: { hour: 19, confirmedCells: 'four', openQuests: 'three', stationsAlone: 'one' },
} as const;

/** facts.md §5.3: the six dimensions of Sense–Engage–Govern. */
export const SEG_DIMENSIONS = [
  'contribution mode',
  'twin coupling',
  'incentive substrate',
  'verification locus',
  'temporal regime',
  'access threshold',
] as const;

/**
 * facts.md §6 (Jimmy, Nov 29, 2026; D83): the publication timeline marks these years, which
 * have no paper, with this label and small line drawings of everyday care (objects and an
 * adult's hands only; src/data/care-sketches.ts). The label is the only text they add.
 */
export const PUB_TIMELINE_MARK = {
  facts: '6',
  label: 'Full-time dad',
  years: [2024, 2025],
  /** The drawings in each marked year, left to right. */
  sketches: { 2024: ['stroller'], 2025: ['book', 'blocks'] },
} as const satisfies {
  facts: string;
  label: string;
  years: readonly number[];
  sketches: Record<number, readonly CareSketchId[]>;
};
