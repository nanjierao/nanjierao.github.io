// The research map on /research/ (D111, Wave 2 brief 03): a 4 × 4 grid of where knowledge of a
// person or place comes from (columns) by what the research asks about it (rows), with the
// research items placed in its cells. Each item is a node, shown three ways at once: its shape
// is its type (circle = paper or study, square = project, triangle = demo), its label is its
// name (a link to its page on this site), and its color and a written tag are its context
// (Personal, Embodied or Civic, the research pages' `context`).
//
// Placement follows Jimmy's plan for the redesign. Where the plan names only a column, or only a
// row, the cell follows what content/facts.md says the item asks and what data it reads; each
// node's `reason` says why, and `facts` names the sections it rests on. Work that fits no cell
// clearly is listed under the map instead (MAP_ALSO), so nothing on the research overview goes
// missing. Manuscripts in preparation are left out (D28).
//
// Demos take their address from the "Try it" hub (src/data/try.ts), which takes it from the
// build's `live` field, so the LociVision Worker's address stays written in one place (D93).
// tests/unit/research-map.test.ts checks every link, year and number here against the content
// and facts.md.
import type { CONTEXTS } from '../content/schemas.ts';

/** Columns: where knowledge of a person or place comes from. */
export const MAP_COLUMNS = [
  { id: 'ask', label: 'Asking the person' },
  { id: 'records', label: 'Reading their records' },
  { id: 'body', label: 'Sensing hands and gaze' },
  { id: 'places', label: 'Sensing places' },
] as const;

/** Rows: what the research asks. */
export const MAP_ROWS = [
  { id: 'rely', label: 'Which to rely on?' },
  { id: 'accuracy', label: 'How accurate and well grounded?' },
  { id: 'privacy', label: 'What does it cost in privacy?' },
  { id: 'teachers', label: 'How do teachers use it?' },
] as const;

export const MAP_AXES = {
  columns: 'Where knowledge of a person or place comes from',
  rows: 'What the research asks',
} as const;

export const MAP_TITLE = 'Research map';

/** The one sentence under the heading that says how to read the map. */
export const MAP_HOW_TO_READ =
  'Each column is where knowledge of a person or place comes from and each row is what my research asks about it; in a cell, a shape gives an item’s type, and a color with its word gives its context.';

export type MapColumnId = (typeof MAP_COLUMNS)[number]['id'];
export type MapRowId = (typeof MAP_ROWS)[number]['id'];
/** A cell, column then row, e.g. "records-accuracy". Its id on the page is "map-records-accuracy". */
export type MapCell = `${MapColumnId}-${MapRowId}`;
export type MapContext = (typeof CONTEXTS)[number];

export type NodeType = 'paper' | 'project' | 'demo';

/** The type as the key and the filter buttons write it; the shape says the same. */
export const NODE_TYPES: ReadonlyArray<{ id: NodeType; label: string; shape: string }> = [
  { id: 'paper', label: 'Paper or study', shape: 'Circle' },
  { id: 'project', label: 'Project', shape: 'Square' },
  { id: 'demo', label: 'Demo', shape: 'Triangle' },
];

/** A demo's address comes from its card on the "Try it" hub (src/data/try.ts). */
export interface TryRef {
  tryCard: string;
}

export interface MapNode {
  id: string;
  /** Its name, as its page or facts.md gives it. */
  label: string;
  type: NodeType;
  /** The word for the type in the node's tag, where "Paper" would be wrong (a dissertation study). */
  typeWord?: string;
  context: MapContext;
  /**
   * A paper's year; a project's or demo's year as facts.md gives it or, where facts.md gives
   * none, the year of the paper or study it was built for.
   */
  year: number;
  /** A page on this site (with a heading's anchor where the page has one), or a demo. */
  href: string | TryRef;
  /** The publication (src/content/publications.yaml) this node is. */
  publication?: string;
  /** The build (src/content/builds/) this node is, or whose demo it is. */
  build?: string;
  /** The research pages it belongs to: its publication's or build's `themes`, or its own page. */
  themes: readonly string[];
  cells: readonly MapCell[];
  /** One line: why it sits in each of its cells. */
  reason: string;
  /** The sections of content/facts.md the placement rests on. */
  facts: string;
}

export const MAP_NODES: readonly MapNode[] = [
  // ── Personal: the dissertation (facts.md §5.1, §5.2) ─────────────────────
  {
    id: 'study-1',
    label: 'Study 1: asking (35 transcripts)',
    type: 'paper',
    typeWord: 'Study',
    context: 'personal',
    year: 2026,
    href: '/research/interest-identification/#study-1-asking',
    themes: ['interest-identification'],
    cells: ['ask-rely', 'ask-accuracy'],
    reason:
      'Rely: the asking half of the dissertation’s question, from what student interests should be identified. Accuracy: of the 57 units the tutor asserted about participants’ interests, 34 (59.6%) were inferred (not shown in what they said, which does not make them false).',
    facts: '§5.1, §5.2',
  },
  {
    id: 'study-2',
    label: 'Study 2: reading records (IEEE ICALT 2026)',
    type: 'paper',
    context: 'personal',
    year: 2026,
    href: '/research/interest-identification/#study-2-reading-records-ieee-icalt-2026',
    publication: 'icalt-2026-interest-extraction',
    themes: ['interest-identification', 'grounding'],
    cells: ['records-rely', 'records-accuracy', 'records-privacy'],
    reason:
      'Rely: browsing history against social media posts as sources of a student’s interests. Accuracy: 69.8% vs. 56.3% of interests confirmed, and 505 of 1,130 explanation units (44.7%) inferred (not shown in the student’s material, which does not make them false). Privacy: a protocol of self-curation, sensitive-content filtering and non-retention.',
    facts: '§5.1, §5.2, §6 [2]',
  },
  {
    id: 'interest-extraction-pipeline',
    label: 'LLM interest-extraction pipeline',
    type: 'project',
    context: 'personal',
    // facts.md §7 dates it by its study only ("ICALT 2026 study").
    year: 2026,
    href: '/builds/interest-extraction-pipeline/',
    build: 'interest-extraction-pipeline',
    themes: ['interest-identification', 'grounding'],
    cells: ['records-accuracy', 'records-privacy'],
    reason:
      'Accuracy: the pipeline that extracted Study 2’s interests, with explanations, used by 77 participants. Privacy: no cross-call retention.',
    facts: '§7, §5.1',
  },
  // ── Personal: PairAudit (facts.md §5.11; working paper and local evaluation suite) ──
  {
    id: 'pair-audit',
    label: 'PairAudit',
    type: 'project',
    context: 'personal',
    year: 2026,
    href: '/builds/pair-audit/',
    build: 'pair-audit',
    themes: ['grounding'],
    cells: ['records-accuracy', 'records-privacy'],
    reason:
      'Accuracy: joins AI chat logs with one person’s records across 18 data streams to see what the chat log alone misses. Privacy: processed on his own computer, with nothing uploaded.',
    facts: '§5.11, §7',
  },
  {
    id: 'pair-audit-sandbox',
    label: 'PairAudit sandbox',
    type: 'demo',
    context: 'personal',
    year: 2026,
    href: { tryCard: 'pair-audit' },
    build: 'pair-audit',
    themes: ['grounding'],
    cells: ['records-accuracy', 'records-privacy'],
    reason:
      'Accuracy: four labs on grounding, on synthetic personas. Privacy: nothing a visitor types or clicks leaves the browser.',
    facts: '§5.11, §7',
  },
  // ── Personal: teacher support (facts.md §5.5) ─────────────────────────────
  {
    id: 'icalt-2021-visual-efficiency',
    label: 'Visualizing students’ information for teachers (IEEE ICALT 2021)',
    type: 'paper',
    context: 'personal',
    year: 2021,
    href: '/research/teacher-support/',
    publication: 'icalt-2021-visual-efficiency',
    themes: ['teacher-support'],
    cells: ['records-teachers'],
    reason:
      'Teachers: how a teacher takes in what is known about students, their personal relevant information shown as plain text, a mind map or a story illustration, in a hypothetical teaching scenario.',
    facts: '§5.5, §6 [5]',
  },
  {
    id: 'hcii-2022-information-retrieval',
    label: 'Information retrieval for teaching support (HCII 2022)',
    type: 'paper',
    context: 'personal',
    year: 2022,
    href: '/research/teacher-support/',
    publication: 'hcii-2022-information-retrieval',
    themes: ['teacher-support'],
    cells: ['records-teachers'],
    reason:
      'Teachers: PRIS retrieves students’ personal information while the teacher speaks; compared with notecards, it showed better usability and lower teacher cognitive load.',
    facts: '§5.5, §6 [11]',
  },
  {
    id: 'icalt-2023-context-for-contextualizing',
    label: 'Design implications for adaptive teacher support (IEEE ICALT 2023)',
    type: 'paper',
    context: 'personal',
    year: 2023,
    href: '/research/teacher-support/',
    publication: 'icalt-2023-context-for-contextualizing',
    themes: ['teacher-support'],
    cells: ['ask-teachers'],
    reason:
      'Teachers, by asking: focus groups with teachers about contextualizing, with three categories of context (time, activity, location).',
    facts: '§5.5, §6 [4]',
  },
  // ── Embodied: hands and gaze (facts.md §5.4, §7) ─────────────────────────
  {
    id: 'hands-as-narrators',
    label: 'Hands as Narrators (ICIDS 2026)',
    type: 'paper',
    context: 'embodied',
    year: 2026,
    href: '/research/embodied-learning/#hands-as-narrators-icids-2026',
    publication: 'icids-2026-hands-as-narrators',
    themes: ['embodied-learning'],
    cells: ['body-accuracy'],
    reason:
      'Accuracy: logged scrubs and keystrokes with a webcam gaze stream (N = 24); each episode is anchored to a logged event rather than to webcam gaze alone, which is spatially noisy.',
    facts: '§5.4, §6 [1]',
  },
  {
    id: 'gaze-log-platform',
    label: 'Gaze and interaction-log study platform',
    type: 'project',
    context: 'embodied',
    // facts.md §7 dates it by its study only ("ICIDS 2026 study"; the build year is a TODO).
    year: 2026,
    href: '/builds/gaze-log-platform/',
    build: 'gaze-log-platform',
    themes: ['embodied-learning'],
    cells: ['body-accuracy'],
    reason:
      'Accuracy: WebGazer.js gaze synchronized with time-stamped scrubbing and keystrokes, each inferred episode anchored to a logged event to offset webcam gaze noise.',
    facts: '§7, §5.4',
  },
  {
    id: 'hcii-2021-puppet-system',
    label: 'Flexible Low-Cost Digital Puppet System (HCII 2021)',
    type: 'paper',
    context: 'embodied',
    year: 2021,
    href: '/research/embodied-learning/#puppets-avatars-and-emotion-in-storytelling',
    publication: 'hcii-2021-puppet-system',
    themes: ['embodied-learning'],
    cells: ['body-rely'],
    reason:
      'Rely: its study set physical puppet enactment against the system’s virtual animation, driven by tracked puppets (23 valid MTurk responses).',
    facts: '§5.4, §5.10, §6 [6]',
  },
  {
    id: 'puppet-system',
    label: 'Unity puppet storytelling system',
    type: 'project',
    context: 'embodied',
    // facts.md §7: 2018–21; its paper is HCII 2021.
    year: 2021,
    href: '/builds/puppet-system/',
    build: 'puppet-system',
    themes: ['embodied-learning'],
    cells: ['body-rely'],
    reason:
      'Rely: 3D-printed puppets tracked by a YOLO detector and IMUs, whose perception study (23 MTurk workers) compared the virtual animation with physical enactment.',
    facts: '§7, §5.10',
  },
  {
    id: 'ieeevr-2020-ar-smart-glasses',
    label: 'AR smart glasses for everyday learning (IEEE VR 2020)',
    type: 'paper',
    context: 'embodied',
    year: 2020,
    href: '/research/embodied-learning/#ar-smart-glasses-for-everyday-learning-ieee-vr-2020',
    publication: 'ieeevr-2020-ar-smart-glasses',
    themes: ['embodied-learning'],
    cells: ['body-rely'],
    reason:
      'Rely: display triggered by object detection against display on spoken request, within subjects (N = 25).',
    facts: '§5.4, §5.10, §6 [12]',
  },
  {
    id: 'ar-smart-glasses',
    label: 'AR smart-glasses apps',
    type: 'project',
    context: 'embodied',
    year: 2020,
    href: '/builds/ar-smart-glasses/',
    build: 'ar-smart-glasses',
    themes: ['embodied-learning'],
    cells: ['body-rely'],
    reason:
      'Rely: two Vuzix Blade apps, one showing information on object detection and one on spoken request (N = 25).',
    facts: '§7, §5.4',
  },
  // ── Civic: the city (facts.md §5.3) ──────────────────────────────────────
  {
    id: 'dtrue-2026-csudt-framework',
    label: 'Crowd-sourced urban digital twins (DTRUE 2026)',
    type: 'paper',
    context: 'civic',
    year: 2026,
    href: '/research/civic-digital-twins/',
    publication: 'dtrue-2026-csudt-framework',
    themes: ['civic-digital-twins'],
    cells: ['places-rely', 'places-privacy'],
    reason:
      'Rely: an event is confirmed only when a sensor anomaly, a citizen report and a social post agree in the same map cell. Privacy: the framework’s privacy boundary, grounded in contextual integrity.',
    facts: '§5.3, §6 [10]',
  },
  {
    id: 'cs-udt',
    label: 'CS-UDT flood digital twin',
    type: 'project',
    context: 'civic',
    year: 2026,
    href: '/builds/cs-udt/',
    build: 'cs-udt',
    themes: ['civic-digital-twins'],
    cells: ['places-rely', 'places-privacy'],
    reason:
      'Rely: the three-channel convergence rule, with a one-tap quest to nearby residents when only two channels are present. Privacy: the talk’s version stores no exact coordinates and keeps device ids only as hashes.',
    facts: '§5.3, §7',
  },
  {
    id: 'cs-udt-demo',
    label: 'CS-UDT demo',
    type: 'demo',
    context: 'civic',
    year: 2026,
    href: { tryCard: 'cs-udt' },
    build: 'cs-udt',
    themes: ['civic-digital-twins'],
    cells: ['places-rely'],
    reason:
      'Rely: sensor readings, residents’ reports and social posts converge into confirmed flood events, on a simulated replay.',
    facts: '§5.3',
  },
  // ── Places at home: LociVision and its spatial reading (facts.md §7) ────
  // Neither has a research page; Personal, as what a system learns about one user, here a home.
  {
    id: 'locivision',
    label: 'LociVision',
    type: 'project',
    context: 'personal',
    year: 2026,
    href: '/builds/locivision/',
    build: 'locivision',
    themes: [],
    cells: ['places-accuracy', 'places-privacy'],
    reason:
      'Accuracy: Claude proposes what each photo of a home shows, and nothing is saved until the owner confirms. Privacy: the Worker keeps no photos and no readings, only hashed counts for an hour.',
    facts: '§7',
  },
  {
    id: 'locivision-demo',
    label: 'LociVision demo',
    type: 'demo',
    context: 'personal',
    year: 2026,
    href: { tryCard: 'locivision' },
    build: 'locivision',
    themes: [],
    cells: ['places-accuracy', 'places-privacy'],
    reason:
      'Accuracy: a made-up household with sample photos and records Claude made in advance. Privacy: before the first photo, a one-time notice; the Worker keeps no photos.',
    facts: '§7',
  },
  {
    id: 'fengshui-hci',
    label: 'Feng Shui × HCI: Spatial Reading',
    type: 'project',
    context: 'personal',
    year: 2026,
    href: '/builds/fengshui-hci/',
    build: 'fengshui-hci',
    themes: [],
    cells: ['places-accuracy', 'places-privacy'],
    reason:
      'Accuracy: a reading of a room photo that may cite only a checked knowledge base, with quotations checked against the stored texts. Privacy: the same Worker, which keeps no photos.',
    facts: '§7',
  },
  {
    id: 'fengshui-hci-demo',
    label: 'Spatial reading demo',
    type: 'demo',
    context: 'personal',
    year: 2026,
    href: { tryCard: 'fengshui-hci' },
    build: 'fengshui-hci',
    themes: [],
    cells: ['places-accuracy', 'places-privacy'],
    reason:
      'Accuracy: a sample room photo with a reading made in advance. Privacy: a photo goes to Claude only after a one-time notice, through the same Worker, which keeps no photos.',
    facts: '§7',
  },
];

/**
 * Work on the research overview that fits no cell clearly: listed under the map, so nothing
 * disappears. Papers link their entry on /publications/; the ongoing study is named by its own
 * title only (facts.md §5.9, CLAUDE.md content rule 12).
 */
export type MapAlso =
  /** A paper, named as facts.md §5.4 and §5.6 describe it, with its venue. */
  | { kind: 'publication'; id: string; label: string; reason: string }
  /** A build or a research page, named by its own title. */
  | { kind: 'build' | 'theme'; id: string; reason: string };

export const MAP_ALSO: readonly MapAlso[] = [
  {
    kind: 'publication',
    id: 'hcomp-2020-explanation-types',
    label: 'Explanation types and user motivations in recommender systems (AAAI HCOMP 2020)',
    reason: 'How explanations shape recommender use: none of the four sources, none of the rows.',
  },
  {
    kind: 'publication',
    id: 'interact-2023-everyday-inspired-movies',
    label: 'Everyday-inspired movie recommendation from personal social media (IFIP INTERACT 2023)',
    reason:
      'Reads personal social media, but compares recommendations with human judgment, not one of the rows.',
  },
  {
    kind: 'publication',
    id: 'chi-2020-self-avatars',
    label:
      'Self-avatars and story-relevant avatars in children’s creative storytelling (ACM CHI 2020)',
    reason: 'Avatars in storytelling: no sensing of hands, gaze or places.',
  },
  {
    kind: 'publication',
    id: 'icids-2019-emotional-priming',
    label: 'Interactive emotional priming and storytelling (ICIDS 2019)',
    reason: 'Emotional priming in storytelling: none of the four sources.',
  },
  {
    kind: 'build',
    id: 'xprize-avatar-robot',
    reason: 'Motion-capture teleoperation of a robot: none of the rows.',
  },
  {
    kind: 'build',
    id: 'cte-activity-recognition',
    reason: 'Gaze and first-person video, but facts.md has no year for it and no row fits clearly.',
  },
  {
    kind: 'theme',
    id: 'data-analysis-through-ai',
    reason: 'Ongoing; outside the three contexts (D69), named by its title only (rule 12).',
  },
];

/** A cell's id on the page, for links: "records-accuracy" → "map-records-accuracy". */
export const cellAnchor = (cell: MapCell): string => `map-${cell}`;

/** Every cell, row by row, in the table's reading order. */
export const MAP_CELLS: readonly MapCell[] = MAP_ROWS.flatMap((row) =>
  MAP_COLUMNS.map((column) => `${column.id}-${row.id}` as MapCell),
);

/** "Reading their records · How accurate and well grounded?" for "records-accuracy" (or with
 *  another separator, such as ", " for a sentence read aloud). */
export function cellLabel(cell: MapCell, separator = ' · '): string {
  const [column, row] = cell.split('-') as [MapColumnId, MapRowId];
  const columnLabel = MAP_COLUMNS.find((item) => item.id === column)?.label;
  const rowLabel = MAP_ROWS.find((item) => item.id === row)?.label;
  if (!columnLabel || !rowLabel) throw new Error(`No such map cell: ${cell}`);
  return `${columnLabel}${separator}${rowLabel}`;
}

/** Whether a string names a cell of the map ("records-accuracy"). */
export const isMapCell = (cell: string): cell is MapCell =>
  (MAP_CELLS as readonly string[]).includes(cell);

/** The nodes in one cell, in the order of MAP_NODES. */
export const nodesIn = (cell: MapCell): MapNode[] =>
  MAP_NODES.filter((node) => node.cells.includes(cell));

/**
 * The cells an item sits in, as the ids of the cells on /research/ ("map-records-accuracy"),
 * in the table's reading order, for a "Where this fits" link: a publication or a build by its
 * own nodes (a build's demo included), a research page by the nodes that belong to it (its
 * publications and builds, and a study of its own such as the dissertation's Study 1). An item
 * that is not on the map has none.
 */
export function mapCellsFor(kind: 'theme' | 'build' | 'publication', id: string): string[] {
  const nodes = MAP_NODES.filter((node) =>
    kind === 'theme'
      ? node.themes.includes(id)
      : kind === 'build'
        ? node.build === id
        : node.publication === id,
  );
  const cells = new Set(nodes.flatMap((node) => node.cells));
  return MAP_CELLS.filter((cell) => cells.has(cell)).map(cellAnchor);
}
