// The words of the publications page's filters and its "Working papers" group (D112, redesign
// brief 07). tests/unit/publications-page.test.ts checks each label against content/facts.md and
// the site's own content.

/**
 * The theme filter: the research themes as facts.md §5 names them in its overview ("Personal
 * (§5.1 interest identification, §5.2 grounding, §5.5 teacher support, §5.6 explanation and
 * recommendation) · Embodied (§5.4 ...) · Civic (§5.3 civic digital twins)"), in that order. A
 * theme with a research page (src/content/themes/) has its page's id, and a paper is in it when
 * its own `themes` names it. §5.6 has no page: it names its two papers itself, so they are listed
 * here by id.
 */
export const PUB_FILTER_THEMES = [
  { id: 'interest-identification', label: 'Interest identification', facts: '5.1' },
  { id: 'grounding', label: 'Grounding', facts: '5.2' },
  { id: 'teacher-support', label: 'Teacher support', facts: '5.5' },
  {
    id: 'explanation-recommendation',
    label: 'Explanation and recommendation',
    facts: '5.6',
    publications: ['hcomp-2020-explanation-types', 'interact-2023-everyday-inspired-movies'],
  },
  // facts.md §5.4's heading, which is the research page's title too.
  { id: 'embodied-learning', label: 'Embodied and creative learning', facts: '5.4' },
  { id: 'civic-digital-twins', label: 'Civic digital twins', facts: '5.3' },
] as const;

/** The role filter: Jimmy's place in the author list (`firstAuthor`, facts.md §6 "*"). */
export const PUB_FILTER_ROLES = [
  { id: 'first-author', label: 'First author' },
  { id: 'co-author', label: 'Co-author' },
] as const;

/** The type filter: the publication's `type`, named as the page's two sections are. */
export const PUB_FILTER_TYPES = [
  { id: 'conference', label: 'Conference papers' },
  { id: 'extended-abstract', label: 'Extended abstracts, posters, workshop papers' },
] as const;

/** The facets' names, as the filter groups show them. */
export const PUB_FACET_LABELS = {
  theme: 'Theme',
  role: 'My role',
  type: 'Type',
  year: 'Year',
} as const;

/** A work facts.md calls a working paper: named, described and linked to its build page. */
export interface WorkingPaper {
  /** Its id on the page, for links to it. */
  id: string;
  name: string;
  /** What it is, in facts.md's words. */
  description: string;
  /** Its build page (src/content/builds/), which holds its status and is its "Project". */
  build: string;
  /** Its status, exactly as facts.md gives it and its build page's datasheet shows it. */
  status: string;
  facts: string;
}

/**
 * Work facts.md calls a working paper, listed apart from the peer-reviewed papers, with its status
 * exactly as facts.md gives it, no conference or journal name, no submission status and never
 * "open source". None today: the section is hidden while the list is empty. The manuscripts in
 * preparation (facts.md §6, D28) are not working papers in this sense and stay off the page until
 * Jimmy approves them (FLAGS.showWorkingPapers).
 */
export const WORKING_PAPERS: readonly WorkingPaper[] = [];
