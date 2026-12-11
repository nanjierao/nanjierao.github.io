// The /ask page's words, its question chips and the titles of the pages its answers cite. The
// answers themselves live in content/qa-library.yaml (read by src/lib/ask.ts).
import type { Audience } from '../lib/ask.ts';

export const ASK_TITLE = 'Ask';

export const ASK_DESCRIPTION =
  'Questions about the work of Nanjie (Jimmy) Rao, with stored answers written from this site’s own pages and searched in your browser.';

/** The intro, in Jimmy's voice (content rule 7: first person on content pages). */
export const ASK_LEDE =
  'Questions about my work, with answers stored on this page. Each answer is written from this site’s own pages and links the ones its facts come from.';

/** Beside the search box, which only exists where scripts run. */
export const ASK_SEARCH_NOTE =
  'Your question is matched against the stored answers here, in your browser. It is not sent anywhere or saved. No AI model answers it: the answers were written in advance.';

/** Shown in the results area before anything is typed. */
export const ASK_HINT = 'Type a question, or pick one below.';

/**
 * Suggested questions for each kind of visitor, by id in content/qa-library.yaml. A chip shows
 * only while its item is shown; tests/unit/ask.test.ts checks each id and its audience.
 */
export const ASK_CHIPS: ReadonlyArray<{ audience: Audience; label: string; ids: string[] }> = [
  {
    audience: 'general',
    label: 'For anyone',
    ids: ['who', 'one-line-research', 'study2', 'pair-audit-sandbox', 'hand-enactment', 'contact'],
  },
  {
    audience: 'faculty',
    label: 'For faculty',
    ids: ['dissertation', 'grounding', 'publications', 'teacher-support', 'teaching', 'honors'],
  },
  {
    audience: 'industry',
    label: 'For industry',
    ids: ['llm-skills', 'ai-eval-post-training-fit', 'hardware', 'stack', 'xprize', 'cv'],
  },
  {
    audience: 'students',
    label: 'For students',
    ids: ['four-constructs', 'iiu', 'teaching', 'mentoring', 'courses-could-teach'],
  },
];

/**
 * Pages of this site an answer may cite that are not a build or a research topic (those take
 * their titles from their own pages), each with the file that makes it. A source the page does
 * not know stops the build, so no answer links a page that isn't there.
 */
export const ASK_PAGES: Readonly<Record<string, { title: string; file: string }>> = {
  '/about/': { title: 'About', file: 'src/pages/about.astro' },
  '/cv/': { title: 'CV', file: 'src/pages/cv.astro' },
  '/research/': { title: 'Research overview', file: 'src/pages/research/index.astro' },
  '/research/experiments/': {
    title: 'Controlled experiments',
    file: 'src/pages/research/experiments.astro',
  },
  '/publications/': { title: 'Publications', file: 'src/pages/publications.astro' },
  '/builds/': { title: 'Builds', file: 'src/pages/builds/index.astro' },
  '/teaching/': { title: 'Teaching', file: 'src/pages/teaching.astro' },
  '/privacy/': { title: 'Privacy', file: 'src/pages/privacy.astro' },
  '/try/': { title: 'Try it', file: 'src/pages/try.astro' },
  '/scenes/': { title: 'Sketch scenes', file: 'src/pages/scenes.astro' },
  '/demos/csudt/': { title: 'CS-UDT demo', file: 'src/pages/demos/csudt/index.astro' },
  '/demos/pair-audit/': {
    title: 'PairAudit sandbox',
    file: 'public/demos/pair-audit/index.html',
  },
};
