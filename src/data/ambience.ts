// The findings behind the "Sea life" and "Memory pieces" backgrounds (D80). Each creature or
// tile in the margins stands for one work, and "Show a finding" opens one of the findings below
// in a card, with the threads it shares with other findings.
//
// Every sentence is taken from the data modules the site's pages already show, whose own tests
// hold them to content/facts.md: the home section's studies (learners-teachers.ts), the figures
// (figures.ts), the sketch scenes (sketch-scenes.ts) and the Experiments page (experiments.ts).
// The few sentences written here put those modules' numbers into words, or use a number that
// tests/unit/ambience.test.ts finds in facts.md. Thread names are terms of the home page's word
// cloud (content/wordcloud.yaml), with its blurbs where they fit. Left out on purpose: the
// IEEE VR 2020 study, whose quiz result waits on Jimmy (experiments.ts), and the class study
// (facts.md §5.9, CLAUDE.md rule 12). No participant quotation: the one quotation is the
// dissertation's own takeaway, which facts.md §5.1 allows.
import { CO_AUTHORED, FIRST_AUTHOR, NOTES as EXPERIMENT_NOTES } from './experiments.ts';
import { GROUNDING, STUDY1_KNOWLEDGE, STUDY1_STATS, STUDY2_STATS } from './figures.ts';
import { GROUNDING_NOTE, LEARNER_STUDIES, SOURCES_FIGURE } from './learners-teachers.ts';
import { SCENES, SUMMARY_LABELS, type Result, type SceneId } from './sketch-scenes.ts';

/** The dissertation has no entry in publications.yaml; it is cited as the Experiments page does. */
export const DISSERTATION = 'dissertation';

/** The works, oldest first; within 2026 in the order of the home page's scenes. */
export const WORKS = [
  'icalt-2021-visual-efficiency',
  'hcii-2022-information-retrieval',
  'icalt-2023-context-for-contextualizing',
  'icalt-2026-interest-extraction',
  DISSERTATION,
  'icids-2026-hands-as-narrators',
  'dtrue-2026-csudt-framework',
] as const;

export type WorkId = (typeof WORKS)[number];

export interface Thread {
  /** A term of the word cloud. */
  term: string;
  /** Written here where the word cloud's blurb speaks of one paper only; otherwise its blurb. */
  line?: string;
}

/** What the findings share, in the order the card lists them. */
export const THREADS: Thread[] = [
  { term: 'asking vs. reading records' },
  { term: 'grounded vs. inferred' },
  { term: 'LLM tutors' },
  { term: 'interest phases' },
  {
    term: 'social media posts',
    // The word cloud's blurb compares posts with browsing history in IEEE ICALT 2026 only.
    line: 'An LLM reads posts: for a student’s interests, and for flooding in a city.',
  },
  { term: 'crowd-sourced sensing' },
  { term: 'teacher support tools' },
  { term: 'hand enactment' },
];

export interface Finding {
  work: WorkId;
  /** Terms from THREADS, at most two. */
  threads: string[];
  /** The label of the button that opens it from another finding's card. */
  short: string;
  /** The finding, one or two sentences. */
  text: string;
  /** A number set large over the text, where the finding has one. */
  big?: string;
  /** True when the text starts with `big`, so the card sets the start of the sentence large. */
  lead?: boolean;
  /** Who took part, or the caveat that goes with the number. */
  note?: string;
}

function scene(id: SceneId) {
  const found = SCENES.find((item) => item.id === id);
  if (!found) throw new Error(`No sketch scene "${id}"`);
  return found;
}

function result(id: SceneId, index: number): Result {
  const found = scene(id).results[index];
  if (!found) throw new Error(`Sketch scene "${id}" has no result ${index}`);
  return found;
}

function study(id: string) {
  const found = LEARNER_STUDIES.find((item) => item.id === id);
  if (!found) throw new Error(`No study "${id}" in learners-teachers.ts`);
  return found;
}

/** Sentences of a paragraph; a decimal point ("69.8") does not end one. */
export function sentences(text: string): string[] {
  return text.split(/(?<=[.!?”])\s+(?=[A-Z“])/);
}

const sentence = (text: string) => (/[.!?”)]$/.test(text) ? text : `${text}.`);

/** A share written "(44.7%)" in figures.ts, without its brackets. */
const share = (text: string | undefined) => (text ?? '').replace(/[()]/g, '');

/** A scene's result whose number starts the sentence ("38.2%" + "of each student’s …"). */
function leadResult(id: SceneId, index: number): Pick<Finding, 'big' | 'lead' | 'text'> {
  const { big, text } = result(id, index);
  if (!big) throw new Error(`Result ${index} of "${id}" has no number`);
  return { big, lead: true, text: `${big} ${text}` };
}

const icalt2026 = study('icalt-2026');
const icids2026 = study('icids-2026');
const dissertation = study('dissertation');
const [askedTotal, askedUnits, nameOnly, individualPhase] = STUDY1_STATS;
const [replyKnowledge, laterKnowledge] = STUDY1_KNOWLEDGE;
const [extractorUnits, tutorUnits] = GROUNDING;
const addedBySources = STUDY2_STATS[2]!;
const city = scene('city');

const caveat = GROUNDING_NOTE[1]!;
const inferred = (row: typeof tutorUnits) =>
  row!.segments.find((part) => part.kind === 'inferred')!;
const grounded = (row: typeof tutorUnits) =>
  row!.segments.find((part) => part.kind === 'grounded')!;
const domain = (row: typeof replyKnowledge) => row!.segments.find((part) => part.kind === 'focus')!;

/** The dissertation's Study 1 reports an association (experiments.ts, the note on claims). */
const ASSOCIATION = sentences(EXPERIMENT_NOTES[0]!.text[0]!).find((text) =>
  text.includes('association'),
)!;

export const FINDINGS: Finding[] = [
  {
    work: 'icalt-2021-visual-efficiency',
    threads: ['teacher support tools'],
    short: 'Story illustrations for teachers',
    text: result('views', 0).text,
    note: scene('views').source,
  },
  {
    work: 'hcii-2022-information-retrieval',
    threads: ['teacher support tools'],
    short: 'PRIS compared with notecards',
    text: result('zoom', 1).text,
    note: leadResult('zoom', 0).text,
  },
  {
    work: 'icalt-2023-context-for-contextualizing',
    threads: ['teacher support tools'],
    short: 'Three categories of context',
    text: result('context', 0).text,
    note: result('context', 1).text,
  },
  {
    work: 'icalt-2026-interest-extraction',
    threads: ['asking vs. reading records', 'social media posts'],
    short: 'Interests confirmed, by source',
    text: sentences(icalt2026.found)[0]!,
    big: scene('dorm').results[0]!.big,
    note: sentences(SOURCES_FIGURE.note)[0],
  },
  {
    work: 'icalt-2026-interest-extraction',
    threads: ['grounded vs. inferred', 'social media posts'],
    short: 'More grounded detail in posts',
    text: sentences(icalt2026.found)[1]!,
    big: scene('dining').results[1]!.big,
  },
  {
    work: 'icalt-2026-interest-extraction',
    threads: ['asking vs. reading records'],
    short: 'What the two sources added',
    big: addedBySources.value,
    lead: true,
    text: sentence(`${addedBySources.value} ${addedBySources.label}`),
    note: sentences(SOURCES_FIGURE.note)[0],
  },
  {
    work: DISSERTATION,
    threads: ['asking vs. reading records'],
    short: 'Asking, teaching, records',
    text: dissertation.found,
  },
  {
    work: DISSERTATION,
    threads: ['asking vs. reading records', 'LLM tutors'],
    short: 'What students said when asked',
    big: askedUnits!.value,
    lead: true,
    text: `${askedUnits!.value} ${askedUnits!.label}; ${nameOnly!.value} ${nameOnly!.label}.`,
    note: sentence(`${askedTotal!.value} ${askedTotal!.label}`),
  },
  {
    work: DISSERTATION,
    threads: ['LLM tutors'],
    short: 'Domain knowledge, added later',
    big: share(domain(laterKnowledge).share),
    text: `Knowledge of the interest’s domain was ${share(domain(replyKnowledge).share)} of the units in the reply to the tutor’s opening question, but ${share(domain(laterKnowledge).share)} of the units ${laterKnowledge!.label.toLowerCase()}.`,
    note: `Counts: ${domain(laterKnowledge).display} of ${laterKnowledge!.total.display} ${laterKnowledge!.total.unit}, and ${domain(replyKnowledge).display} of ${replyKnowledge!.total.display} ${replyKnowledge!.total.unit}.`,
  },
  {
    work: DISSERTATION,
    threads: ['LLM tutors', 'asking vs. reading records'],
    short: 'Disclosure and usefulness',
    big: 'r = .34',
    // facts.md §5.1, as /research/interest-identification/ gives it.
    text: 'More disclosure went with higher perceived usefulness of the interest-based session (r = .34), but not significantly with motivation, relatedness or quiz scores.',
    note: ASSOCIATION,
  },
  {
    work: DISSERTATION,
    threads: ['interest phases', 'LLM tutors'],
    short: 'Interests in a later phase',
    big: individualPhase!.value,
    lead: true,
    text: sentence(`${individualPhase!.value} ${individualPhase!.label}`),
    note: sentence(`${askedTotal!.value} ${askedTotal!.label}`),
  },
  {
    work: DISSERTATION,
    threads: ['interest phases'],
    short: 'Situational interests the sources added',
    big: '54%',
    // facts.md §5.1, Study 2: the two sources "added confirmed interests missing from the
    // self-report form"; "54% of those missing interests were in the two situational phases",
    // which the same section calls "the early, situational phases".
    text: 'Of the confirmed interests that browsing history and posts found and the self-report form missed, 54% were in the two early, situational phases.',
  },
  {
    work: DISSERTATION,
    threads: ['grounded vs. inferred'],
    short: 'Inferred units in the explanations',
    big: share(inferred(extractorUnits).share),
    text: GROUNDING_NOTE[0]!,
    note: caveat,
  },
  {
    work: DISSERTATION,
    threads: ['grounded vs. inferred', 'LLM tutors'],
    short: 'What the tutor inferred',
    big: share(inferred(tutorUnits).share),
    text: `Of the ${tutorUnits!.total.display} units the asking study’s tutor stated about students’ interests, ${inferred(tutorUnits).display} ${inferred(tutorUnits).share} were inferred and ${grounded(tutorUnits).display} ${grounded(tutorUnits).share} grounded in something the student had said.`,
    note: caveat,
  },
  {
    work: 'icids-2026-hands-as-narrators',
    threads: ['hand enactment'],
    short: 'Returning to hand enactments',
    text: icids2026.found,
    note: icids2026.who,
  },
  {
    work: 'dtrue-2026-csudt-framework',
    threads: ['crowd-sourced sensing', 'social media posts'],
    short: 'When three channels agreed',
    ...leadResult('city', 0),
    note: `${SUMMARY_LABELS.data}: ${city.summary.data.charAt(0).toLowerCase()}${city.summary.data.slice(1)}.`,
  },
  {
    work: 'dtrue-2026-csudt-framework',
    threads: ['crowd-sourced sensing'],
    short: 'At the storm’s peak',
    text: result('city', 1).text,
  },
];

/** The dissertation, as the Experiments page cites it. */
const DISSERTATION_CITATION = [...FIRST_AUTHOR, ...CO_AUTHORED].find((row) => row.study)!.study!;

export interface PublicationLike {
  id: string;
  title: string;
  venue: string;
  venueShort?: string | undefined;
  year?: number | undefined;
}

export interface WordLike {
  text: string;
  link: string;
  blurb?: string | undefined;
}

/** What the browser receives (/ambience/findings.json): short keys, indexes for references. */
export interface AmbiencePayload {
  /** `label` is the timeline's: the venue's short name and the year. */
  works: Array<{
    id: string;
    label: string;
    venue: string;
    year: number;
    title: string;
    href: string;
  }>;
  threads: Array<{ term: string; line: string; href: string }>;
  findings: Array<{
    /** Index into works. */
    w: number;
    /** Indexes into threads. */
    t: number[];
    short: string;
    text: string;
    big?: string;
    lead?: boolean;
    note?: string;
  }>;
}

/**
 * The payload, from the publications the site lists and the word cloud's words. A finding whose
 * work the site does not list (a VERIFY entry, for one) is left out.
 */
export function ambiencePayload(
  publications: readonly PublicationLike[],
  words: readonly WordLike[],
): AmbiencePayload {
  const works: AmbiencePayload['works'] = [];
  const index = new Map<string, number>();
  for (const id of WORKS) {
    if (id === DISSERTATION) {
      index.set(id, works.length);
      works.push({
        id,
        label: `Dissertation ${DISSERTATION_CITATION.year}`,
        venue: dissertation.where,
        year: DISSERTATION_CITATION.year,
        title: DISSERTATION_CITATION.title,
        href: dissertation.links[0]!.href,
      });
      continue;
    }
    const publication = publications.find((item) => item.id === id);
    if (!publication || !publication.year) continue;
    index.set(id, works.length);
    works.push({
      id,
      label: `${publication.venueShort ?? publication.venue} ${publication.year}`,
      venue: publication.venue,
      year: publication.year,
      title: publication.title,
      href: `/publications/#${id}`,
    });
  }
  const threads = THREADS.map((thread) => {
    const word = words.find((item) => item.text === thread.term);
    if (!word) throw new Error(`"${thread.term}" is not a word of the word cloud`);
    const line = thread.line ?? word.blurb;
    if (!line) throw new Error(`"${thread.term}" needs a line: its word has no blurb`);
    return { term: thread.term, line, href: word.link };
  });
  const findings: AmbiencePayload['findings'] = [];
  for (const finding of FINDINGS) {
    const w = index.get(finding.work);
    if (w === undefined) continue;
    findings.push({
      w,
      t: finding.threads.map((term) => THREADS.findIndex((thread) => thread.term === term)),
      short: finding.short,
      text: finding.text,
      ...(finding.big ? { big: finding.big } : {}),
      ...(finding.lead ? { lead: true } : {}),
      ...(finding.note ? { note: finding.note } : {}),
    });
  }
  return { works, threads, findings };
}
