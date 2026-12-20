// The search on /ask (src/lib/ask-search.ts), run on the library as the page shows it: made-up
// phrasings find the answer they mean, ranked by the question first; a question with no stored
// answer but a page of its own names that page; nonsense and the topics facts.md §15 keeps off the
// site find nothing, so the page offers the email address instead.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { ASK_PAGES } from '../../src/data/ask.ts';
import { shownAskItems } from '../../src/lib/ask.ts';
import {
  MAX_HITS,
  MAX_PAGES,
  createAskIndex,
  processTerm,
  stem,
  type AskOutcome,
  type AskPage,
} from '../../src/lib/ask-search.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const SHOWN = shownAskItems(new Date(), ROOT);

/** The pages the fallback may name, as src/pages/ask.astro lists them. */
function sitePages(): AskPage[] {
  const pages: AskPage[] = Object.entries(ASK_PAGES).map(([href, page]) => ({
    href,
    title: page.title,
    terms: '',
  }));
  for (const [collection, base] of [
    ['builds', '/builds/'],
    ['themes', '/research/'],
  ] as const)
    for (const file of readdirSync(join(ROOT, 'src', 'content', collection))) {
      const text = readFileSync(join(ROOT, 'src', 'content', collection, file), 'utf8');
      const data = parseYaml(/^---\n([\s\S]*?)\n---/.exec(text)![1]!) as {
        title: string;
        draft?: boolean;
      };
      if (data.draft) continue;
      const id = file.replace(/\.mdx?$/, '');
      pages.push({ href: `${base}${id}/`, title: data.title, terms: id });
    }
  return pages;
}

const index = createAskIndex(
  SHOWN.map(({ id, q, a, keywords }) => ({ id, q, a, keywords })),
  sitePages(),
);

const top = (outcome: AskOutcome) => (outcome.kind === 'found' ? outcome.hits[0]!.id : null);
const ids = (outcome: AskOutcome) =>
  outcome.kind === 'found' ? outcome.hits.map((hit) => hit.id) : [];

describe('the search on /ask', () => {
  it('finds the answer a made-up phrasing means', () => {
    const cases: Array<[query: string, id: string]> = [
      ['how do I email him', 'contact'],
      ['how can I get in touch?', 'contact'],
      ['can I see his resume', 'cv'],
      ["what's the dissertation about", 'dissertation'],
      ['phd thesis', 'dissertation'],
      ['browsing history or social media posts', 'study2'],
      ['xprize robot', 'xprize'],
      ['did he win any awards', 'honors'],
      ['where did he study', 'background'],
      ['what programming languages does he know', 'stack'],
      ['grounded vs inferred', 'grounding'],
      ['what is an IIU', 'iiu'],
      ['flood digital twin', 'digital-twin'],
      ['AR glasses', 'ar-glasses'],
      ['teaching assistant', 'teaching'],
      ['is this an AI chatbot', 'about-this-assistant'],
      ['is my question stored', 'about-this-assistant'],
      ['who is he', 'who'],
      ['puppets', 'puppet-system'],
      ['DTRUE talk', 'talk-dtrue'],
      ['what is the hands portal', 'about-hands'],
      // Covered topics that used to get "not covered" (review of Dec 11, 2026).
      ['who is his advisor', 'background'],
      ['where did he go to college', 'background'],
      ['what was his undergraduate degree', 'background'],
      ['how does his work address privacy?', 'privacy'],
      ['where does he work', 'who'],
    ];
    for (const [query, id] of cases) expect(top(index.search(query)), query).toBe(id);
  });

  it('ranks by the question first: words such as "what" or "work" rank nothing', () => {
    // The answer whose question holds the topic comes first; a weak word the other questions
    // share does not push it down or out.
    expect(ids(index.search('what about privacy'))[0]).toBe('privacy');
    expect(ids(index.search('what did he build for the XPRIZE'))[0]).toBe('xprize');
    expect(ids(index.search('what is his research about'))[0]).toBe('one-line-research');
    expect(ids(index.search('what work has he done on teachers'))).toEqual(['teacher-support']);
    // An answer that only says a word of the query ("name") is not an answer to it.
    expect(index.search('what is his name in chinese').kind).toBe('none');
  });

  it('names a page of the site when no stored answer fits but a page’s title does', () => {
    const pages = (query: string) => {
      const outcome = index.search(query);
      return outcome.kind === 'pages' ? outcome.pages.map((page) => page.href) : outcome.kind;
    };
    expect(pages('what is LociVision')).toEqual(['/builds/locivision/']);
    expect(pages('feng shui')).toEqual(['/builds/fengshui-hci/']);
    // The spatial reading first; a title holding half the words (D120's "reading audit") follows.
    expect(pages('spatial reading')).toEqual(['/builds/fengshui-hci/', '/builds/which-baseline/']);
    expect(pages('Florida reading baseline')).toEqual(['/builds/which-baseline/']);
    for (const query of ['what is LociVision', 'feng shui', 'spatial reading', 'LociVision demo']) {
      const outcome = index.search(query);
      expect(outcome.kind, query).toBe('pages');
      if (outcome.kind === 'pages') expect(outcome.pages.length).toBeLessThanOrEqual(MAX_PAGES);
    }
    // A stored answer comes before any page, and nonsense names no page.
    expect(index.search('xprize').kind).toBe('found');
    expect(index.search('recipe for lasagna').kind).toBe('none');
  });

  it('shows the closest one to three answers, all of them shown on the page', () => {
    const ids = new Set(SHOWN.map((item) => item.id));
    for (const query of ['teacher', 'students', 'data', 'interest', 'LLM evaluation']) {
      const outcome = index.search(query);
      expect(outcome.kind, query).toBe('found');
      if (outcome.kind !== 'found') continue;
      expect(outcome.hits.length, query).toBeGreaterThan(0);
      expect(outcome.hits.length, query).toBeLessThanOrEqual(MAX_HITS);
      for (const hit of outcome.hits) expect(ids.has(hit.id), `${query} → ${hit.id}`).toBe(true);
    }
  });

  it('says a question is not covered when nothing fits', () => {
    for (const query of [
      'asdfgh qwerty',
      'zxqv',
      'recipe for lasagna',
      'weather tomorrow',
      'tell me a joke',
      'does he like football',
    ])
      expect(index.search(query).kind, query).toBe('none');
  });

  it('never answers what facts.md §15 keeps off the site: the email address instead', () => {
    for (const query of [
      'what is his phone number',
      'home address',
      'where does he live',
      'job interviews',
      'job offers',
      'salary',
      'is he a green card holder',
      'immigration',
      'citizenship',
      'what was his GPA',
      'health',
      'what is his address',
      'where is he from',
      'where is he based',
    ])
      expect(index.search(query).kind, query).toBe('none');
    // An email address is a question the page does answer, and so are words that only look
    // like those topics: residents' (citizen) reports, grading as a teaching assistant.
    expect(top(index.search('what is his email address'))).toBe('contact');
    expect(top(index.search('citizen reports of flooding'))).toBe('digital-twin');
    expect(top(index.search('did he grade exams as a TA'))).toBe('teaching');
    // Since D117 (Jimmy, Dec 17, 2026): his status and his work-authorization line, found by the
    // words a recruiter types.
    for (const query of [
      'is he looking for a job',
      'hiring',
      'availability',
      'is he available',
      'relocation',
      'visa',
      'visa status',
      'does he need visa sponsorship',
      'work authorization',
      'job market',
      'is he open to applied scientist roles',
      // Jimmy, Dec 18, 2026 (D118): data science joins the roles.
      'data science',
      'data scientist',
      'learning analytics',
      'quantitative researcher',
    ])
      expect(top(index.search(query)), query).toBe('availability');
  });

  it('waits for a word before it answers', () => {
    expect(index.search('').kind).toBe('empty');
    expect(index.search('   ').kind).toBe('empty');
    expect(index.search('pu').kind).toBe('short');
    expect(index.search('is the').kind).toBe('short');
  });

  it('treats a word and its forms alike', () => {
    expect(stem('teaching')).toBe(stem('teach'));
    expect(stem('studies')).toBe(stem('study'));
    expect(stem('studied')).toBe(stem('study'));
    expect(stem('awards')).toBe(stem('award'));
    expect(processTerm('Résumé')).toBe(processTerm('resume'));
    expect(processTerm('the')).toBeNull();
    expect(processTerm('Where')).toBe('where');
  });
});
