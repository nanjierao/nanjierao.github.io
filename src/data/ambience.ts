// The findings behind the "Sea life" and "Memory pieces" backgrounds (D80). Each creature or
// tile in the margins stands for one work, and "Show a finding" opens one of the findings below
// in a card, with the threads it shares with other findings.
//
// Every sentence is taken from the data modules the site's pages already show, whose own tests
// hold them to content/facts.md: the home section's studies (learners-teachers.ts), the figures
// (figures.ts), the sketch scenes (sketch-scenes.ts) and the Experiments page (experiments.ts).
// The few sentences and notes written here put those modules' numbers into words, or use a
// number that tests/unit/ambience.test.ts finds in facts.md; that test also holds what each of
// them says, and in which order, to facts.md's own sentence. Thread names are terms of the keyword
// index (content/wordcloud.yaml; the word cloud's until D111), with its blurbs where they fit. Left out on purpose: the
// IEEE VR 2020 study, whose quiz result waits on Jimmy (experiments.ts), and the class study
// (facts.md §5.9, CLAUDE.md rule 12). No participant quotation: the one quotation is the
// dissertation's own takeaway, which facts.md §5.1 allows.
import { CO_AUTHORED, FIRST_AUTHOR, NOTES as EXPERIMENT_NOTES } from './experiments.ts';
import { GROUNDING, STUDY1_KNOWLEDGE, STUDY1_STATS, STUDY2_STATS } from './figures.ts';
import { GROUNDING_NOTE, LEARNER_STUDIES, SOURCES_FIGURE } from './learners-teachers.ts';
import { SCENES, SUMMARY_LABELS, type Result, type SceneId } from './sketch-scenes.ts';

/** The dissertation has no entry in publications.yaml; it is cited as the Experiments page does. */
export const DISSERTATION = 'dissertation';

/** The sea creatures of Sea life (src/scripts/ambience/art.ts draws them), one per work. */
export const CREATURES = [
  'starfish',
  'crab',
  'jellyfish',
  'fish',
  'turtle',
  'octopus',
  'whale',
] as const;

export type Creature = (typeof CREATURES)[number];

/** The art's colors: art.css defines each as `--amb-<name>`, with the art's own values (D84). */
export const ART_COLORS = ['paper', 'blue', 'rose', 'warm', 'green', 'violet', 'sand'] as const;

export type ArtColor = (typeof ART_COLORS)[number];

export interface Work {
  id: string;
  /** What stands for it in Sea life; no two works share one. */
  creature: Creature;
  /** The color of its creature, and of its framed tile in Memory pieces. */
  color: ArtColor;
}

/**
 * The works, oldest first; within 2026 in the order of the home page's scenes. Which creature
 * and color stand for which work is set here, not by a work's place in the list (D80).
 */
export const WORKS = [
  { id: 'icalt-2021-visual-efficiency', creature: 'starfish', color: 'warm' },
  { id: 'hcii-2022-information-retrieval', creature: 'crab', color: 'rose' },
  { id: 'icalt-2023-context-for-contextualizing', creature: 'jellyfish', color: 'violet' },
  { id: 'icalt-2026-interest-extraction', creature: 'fish', color: 'blue' },
  { id: DISSERTATION, creature: 'turtle', color: 'green' },
  { id: 'icids-2026-hands-as-narrators', creature: 'octopus', color: 'paper' },
  { id: 'dtrue-2026-csudt-framework', creature: 'whale', color: 'sand' },
] as const satisfies readonly Work[];

export type WorkId = (typeof WORKS)[number]['id'];

export interface Thread {
  /** A term of the keyword index (once the word cloud). */
  term: string;
  /** Written here where the keyword's blurb speaks of one paper only; otherwise its blurb. */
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
    // The keyword's blurb compares posts with browsing history in IEEE ICALT 2026 only. For
    // the flood twin the line says only that posts are one of its three channels (D86): the live
    // demo parsed them with Claude, the copy on this site with keyword rules (facts.md §5.3, D87).
    line: 'An LLM reads posts for a student’s interests; in a flood twin, posts are one of three channels.',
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

/** `text` with `from` replaced by `to`; throws when the source no longer has `from`. */
function swap(text: string, from: string, to: string): string {
  if (!text.includes(from)) throw new Error(`"${from}" is no longer in "${text}"`);
  return text.replace(from, to);
}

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
/**
 * The home section's sentence on the records study, without an "also" that has nothing before it
 * on the card.
 */
const extractorCheck = swap(GROUNDING_NOTE[0]!, 'I also checked', 'I checked');
const inferred = (row: typeof tutorUnits) =>
  row!.segments.find((part) => part.kind === 'inferred')!;
const grounded = (row: typeof tutorUnits) =>
  row!.segments.find((part) => part.kind === 'grounded')!;
const domain = (row: typeof replyKnowledge) => row!.segments.find((part) => part.kind === 'focus')!;

/**
 * The dissertation's Study 1 reports an association (experiments.ts, the note on claims), named
 * as the other findings name it: the asking study (learners-teachers.ts).
 */
const ASSOCIATION = swap(
  sentences(EXPERIMENT_NOTES[0]!.text[0]!).find((text) => text.includes('association'))!,
  'My dissertation’s Study 1',
  'The asking study',
);

/**
 * The flood replay's data are simulated: the first sentence of the city scene's own note, as a
 * label. The rest, on how the live demo and the copy on this site parse reports and posts, is
 * not about the replay: the rule confirms whatever the channels' content (facts.md §5.3).
 */
const SIMULATED = swap(
  sentences(city.note)[0]!,
  'Everything in this scene is simulated: t',
  'Simulated: t',
);

/** The same label without what the replay is modeled on, for a card whose text names it. */
const SIMULATED_DATA = swap(
  SIMULATED,
  'the replay is modeled on a past hurricane, and the reports',
  'the reports',
);

/** "units from 14 participants" → "from 14 participants". */
const laterWho = swap(laterKnowledge!.total.unit, 'units ', '');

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
    // facts.md §5.1 gives the 54% to Study 2 (IEEE ICALT 2026), in the sentence with the 38.2%:
    // the two sources "added confirmed interests missing from the self-report form"; "54% of
    // those missing interests were in the two situational phases". The words are the
    // sentence /research/interest-identification/ shows under that study; "self-report missed"
    // is framing facts.md retires.
    work: 'icalt-2026-interest-extraction',
    threads: ['interest phases'],
    short: 'Situational interests the sources added',
    big: '54%',
    lead: true,
    text: '54% of the interests missing from self-report were in the two situational phases.',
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
    // In the order of the sentence, as facts.md §5.1 gives them: "(9 of 86)", then "(29 of 33,
    // from 14 participants)".
    note: `Counts: ${domain(replyKnowledge).display} of ${replyKnowledge!.total.display} ${replyKnowledge!.total.unit} in the reply; ${domain(laterKnowledge).display} of ${laterKnowledge!.total.display} added later, ${laterWho}.`,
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
    threads: ['grounded vs. inferred'],
    short: 'Inferred units in the explanations',
    big: share(inferred(extractorUnits).share),
    text: extractorCheck,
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
    short: 'When three channels coincided',
    ...leadResult('city', 0),
    // The text says the replay is modeled on Hurricane Irma; the note does not say it again. The
    // card is shown alone, so it carries the abstract's sentence on what a confirmation means: the
    // replay's first confirmed cell is not a flood (facts.md §5.3, D86).
    note: `${SIMULATED_DATA} ${SUMMARY_LABELS.data}: ${city.summary.data.charAt(0).toLowerCase()}${city.summary.data.slice(1)}. ${result('city', 2).text}`,
  },
  {
    // The counts by hour 19, with the abstract's sentence on what they mean (D86).
    work: 'dtrue-2026-csudt-framework',
    threads: ['crowd-sourced sensing'],
    short: 'By hour 19 of the replay',
    text: result('city', 1).text,
    note: `${SIMULATED} ${result('city', 2).text}`,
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
  /** Its research pages (publications.yaml `themes`); the first is the work's page. */
  themes?: readonly string[] | undefined;
}

/** A research page (src/content/themes): its id is its address under /research/. */
export interface PageLike {
  id: string;
  title: string;
}

export interface WordLike {
  text: string;
  link: string;
  blurb?: string | undefined;
}

/** What the browser receives (/ambience/findings.json): short keys, indexes for references. */
export interface AmbiencePayload {
  /**
   * `label` is the timeline's: the venue's short name and the year. `href` is the citation (the
   * work's entry on /publications/, the dissertation's research page); `page` is the research
   * page with more on the work.
   */
  works: Array<{
    id: string;
    label: string;
    venue: string;
    year: number;
    title: string;
    href: string;
    page: { href: string; title: string };
    creature: Creature;
    color: ArtColor;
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
 * The payload, from the publications the site lists, the keyword index's words and the research
 * pages. A finding whose work the site does not list (a VERIFY entry, for one) is left out.
 */
export function ambiencePayload(
  publications: readonly PublicationLike[],
  words: readonly WordLike[],
  pages: readonly PageLike[],
): AmbiencePayload {
  const page = (id: string | undefined, fallback: { href: string; title: string }) => {
    const found = pages.find((item) => item.id === id);
    return found ? { href: `/research/${found.id}/`, title: found.title } : fallback;
  };
  const works: AmbiencePayload['works'] = [];
  const index = new Map<string, number>();
  for (const { id, creature, color } of WORKS) {
    if (id === DISSERTATION) {
      const href = dissertation.links[0]!.href;
      index.set(id, works.length);
      works.push({
        id,
        label: `Dissertation ${DISSERTATION_CITATION.year}`,
        venue: dissertation.where,
        year: DISSERTATION_CITATION.year,
        title: DISSERTATION_CITATION.title,
        href,
        page: page(/^\/research\/([a-z-]+)\/$/.exec(href)?.[1], {
          href,
          title: DISSERTATION_CITATION.title,
        }),
        creature,
        color,
      });
      continue;
    }
    const publication = publications.find((item) => item.id === id);
    if (!publication || !publication.year) continue;
    const href = `/publications/#${id}`;
    index.set(id, works.length);
    works.push({
      id,
      label: `${publication.venueShort ?? publication.venue} ${publication.year}`,
      venue: publication.venue,
      year: publication.year,
      title: publication.title,
      href,
      page: page(publication.themes?.[0], { href, title: publication.title }),
      creature,
      color,
    });
  }
  const threads = THREADS.map((thread) => {
    const word = words.find((item) => item.text === thread.term);
    if (!word) throw new Error(`"${thread.term}" is not a word of the keyword index`);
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
