// The capability map's rules (D122, /capabilities/): what the data looks like, how choices filter
// the work, how the page's address keeps them, and what the status line says. Pure functions over
// plain data, shared by the page, the React island (src/components/capabilities/) and the unit
// tests. The data itself is Jimmy's matrix in src/data/capabilityMatrix.json (facts.md §18);
// src/lib/capabilities.ts checks it and looks up each link's address at build time.

export const CAPABILITIES_HREF = '/capabilities/';
export const CAPABILITIES_TITLE = 'What I can do, and how you can check it';
/** Who he is, what he does and how to read the page, in three sentences (facts.md §2, §18). */
export const CAPABILITIES_LEDE =
  'I have a Ph.D. in Human-Centered Computing. I build things, from AI tools to robots, and I check whether they work. Pick a skill to see the projects and papers behind it.';
/** Over the skills. The numbers beside them are counts, never ratings (facts.md §18), and their
    column says of what. */
export const SKILLS_NOTE = 'The small print names tools I use.';
export const COUNT_UNIT = 'pieces of evidence';
/** Under the questions, until one is picked. */
export const QUESTIONS_NOTE = 'I keep coming back to these. Pick one to see which projects ask it.';

export interface Pillar {
  id: string;
  title: string;
  /** The name on the map. */
  shortTitle: string;
  /** The name over its column of the table. */
  column: string;
  summary: string;
  /** His color for the light theme; the dark theme has a lighter step (capabilities.css). */
  accentColor: string;
}

export interface ResearchQuestion {
  id: string;
  title: string;
  question: string;
}

export interface Skill {
  id: string;
  label: string;
  /** The tools by name, for a reader who scans for one. */
  tools: string;
  category: string;
  pillarIds: readonly string[];
}

export type LinkType = 'demo' | 'code' | 'page' | 'paper';

export interface EvidenceLink {
  type: LinkType;
  label: string;
  href: string;
  /** The link leaves this site. */
  external: boolean;
}

/** One piece of evidence: a system, a study or a practice a visitor can open. */
export interface Evidence {
  id: string;
  group: string;
  title: string;
  year: string;
  tag: string;
  line: string;
  /** The one check the table shows. */
  key: string;
  /** Two or three short facts, each on a chip of its own. */
  chips: readonly string[];
  more: readonly string[];
  pillarIds: readonly string[];
  themeIds: readonly string[];
  /** Each skill this work shows, with the sentence that shows it. */
  skills: Readonly<Record<string, string>>;
  links: readonly EvidenceLink[];
}

export interface Headline {
  id: string;
  value: string;
  label: string;
  /** The page that shows it. */
  href: string;
}

export interface CapabilityMap {
  pillars: readonly Pillar[];
  themes: readonly ResearchQuestion[];
  skillCategories: readonly string[];
  skills: readonly Skill[];
  groups: ReadonlyArray<{ id: string; title: string }>;
  evidence: readonly Evidence[];
}

export type View = 'map' | 'table';

/** What a visitor has chosen: one pillar, one question, any number of skills. */
export interface Choice {
  pillar: string | null;
  theme: string | null;
  skills: readonly string[];
}

export const NOTHING: Choice = { pillar: null, theme: null, skills: [] };

export const isEmpty = (choice: Choice): boolean =>
  !choice.pillar && !choice.theme && choice.skills.length === 0;

/** The work behind a pillar, a question or a skill: every count on the page is one of these. */
export const workOf = (
  evidence: readonly Evidence[],
  kind: 'pillar' | 'theme' | 'skill',
  id: string,
): Evidence[] =>
  evidence.filter((piece) =>
    kind === 'pillar'
      ? piece.pillarIds.includes(id)
      : kind === 'theme'
        ? piece.themeIds.includes(id)
        : id in piece.skills,
  );

/** In the chosen pillar, about the chosen question, and showing any one of the chosen skills. */
export const matches = (piece: Evidence, choice: Choice): boolean =>
  (!choice.pillar || piece.pillarIds.includes(choice.pillar)) &&
  (!choice.theme || piece.themeIds.includes(choice.theme)) &&
  (choice.skills.length === 0 || choice.skills.some((id) => id in piece.skills));

/** What the map lights up for a choice: who is connected, and by which threads. */
export interface Lit {
  pillars: ReadonlySet<string>;
  skills: ReadonlySet<string>;
  /** `pillar|skill`, one for each thread. */
  threads: ReadonlySet<string>;
}

export const threadId = (pillar: string, skill: string): string => `${pillar}|${skill}`;

/**
 * A pillar lights its skills and a skill its pillars, each along its threads; a question lights
 * whatever the work that asks it uses, without threads. Null when nothing is chosen.
 */
export function litBy(map: CapabilityMap, choice: Choice): Lit | null {
  if (isEmpty(choice)) return null;
  const chosen = map.skills.filter((skill) => choice.skills.includes(skill.id));
  if (!choice.pillar && chosen.length === 0) {
    const work = workOf(map.evidence, 'theme', choice.theme!);
    return {
      pillars: new Set(work.flatMap((piece) => piece.pillarIds)),
      skills: new Set(work.flatMap((piece) => Object.keys(piece.skills))),
      threads: new Set(),
    };
  }
  const skills = chosen.length
    ? chosen
    : map.skills.filter((skill) => skill.pillarIds.includes(choice.pillar!));
  return {
    pillars: new Set(choice.pillar ? [choice.pillar] : chosen.flatMap((skill) => skill.pillarIds)),
    skills: new Set(skills.map((skill) => skill.id)),
    threads: new Set(
      skills.flatMap((skill) =>
        skill.pillarIds
          .filter((pillar) => !choice.pillar || pillar === choice.pillar)
          .map((pillar) => threadId(pillar, skill.id)),
      ),
    ),
  };
}

const list = (words: readonly string[], joiner: string): string =>
  words.length < 2
    ? words.join('')
    : `${words.slice(0, -1).join(', ')} ${joiner} ${words.at(-1) ?? ''}`;

/** What the line under the filters says: how many pieces are shown, and what was chosen. */
export interface Status {
  count: string;
  /** Empty while nothing is chosen. */
  what: string;
}

export function statusOf(map: CapabilityMap, choice: Choice): Status {
  const total = map.evidence.length;
  if (isEmpty(choice)) return { count: `Showing all ${total}`, what: '' };
  const shown = map.evidence.filter((piece) => matches(piece, choice)).length;
  const pillar = map.pillars.find((item) => item.id === choice.pillar);
  const theme = map.themes.find((item) => item.id === choice.theme);
  const skills = map.skills.filter((skill) => choice.skills.includes(skill.id));
  const named =
    skills.length > 2
      ? `any of ${skills.length} skills`
      : list(
          skills.map((skill) => skill.label),
          'or',
        );
  const what = [
    named,
    pillar ? `${named ? 'within ' : ''}${pillar.shortTitle}` : '',
    theme ? `${named || pillar ? 'asking ' : ''}“${theme.title}”` : '',
  ].filter(Boolean);
  return {
    count: shown === 0 ? 'Nothing matches all of that at once' : `Showing ${shown} of ${total}`,
    what: what.join(', '),
  };
}

/** The choice and the view an address carries; names the map does not know are ignored. */
export function readAddress(search: string, map: CapabilityMap): { choice: Choice; view: View } {
  const params = new URLSearchParams(search);
  const known = (items: ReadonlyArray<{ id: string }>, id: string | null) =>
    items.some((item) => item.id === id) ? id : null;
  const skills = (params.get('skill') ?? '').split(',').filter((id) => known(map.skills, id));
  return {
    choice: {
      pillar: known(map.pillars, params.get('pillar')),
      theme: known(map.themes, params.get('question')),
      skills: [...new Set(skills)],
    },
    view: params.get('view') === 'table' ? 'table' : 'map',
  };
}

/** The address for a choice, so that what a visitor sees can be sent to someone else. */
export function writeAddress(href: string, choice: Choice, view: View): string {
  const url = new URL(href);
  const set = (name: string, value: string) =>
    value ? url.searchParams.set(name, value) : url.searchParams.delete(name);
  set('pillar', choice.pillar ?? '');
  set('question', choice.theme ?? '');
  set('skill', choice.skills.join(','));
  set('view', view === 'table' ? 'table' : '');
  // Commas stay readable in a shared link.
  url.search = url.searchParams.toString().replaceAll('%2C', ',');
  return url.href;
}

/** "1 piece of evidence", "5 pieces of evidence": the words behind a count. */
export const pieces = (count: number): string =>
  `${count} ${count === 1 ? 'piece' : 'pieces'} of evidence`;
