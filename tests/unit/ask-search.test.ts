// The search on /ask (src/lib/ask-search.ts), run on the library as the page shows it: made-up
// phrasings find the answer they mean, ranked by the question first; nonsense and the topics
// facts.md §15 keeps off the site find nothing, so the page offers the email address instead.
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { shownAskItems } from '../../src/lib/ask.ts';
import {
  MAX_HITS,
  createAskIndex,
  processTerm,
  stem,
  type AskOutcome,
} from '../../src/lib/ask-search.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const SHOWN = shownAskItems(new Date(), ROOT);
const index = createAskIndex(SHOWN.map(({ id, q, a, keywords }) => ({ id, q, a, keywords })));

const top = (outcome: AskOutcome) => (outcome.kind === 'found' ? outcome.hits[0]!.id : null);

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
      ['what is PairAudit', 'pair-audit-sandbox'],
      ['who is he', 'who'],
      ['puppets', 'puppet-system'],
      ['DTRUE talk', 'talk-dtrue'],
      ['what is the hands portal', 'about-hands'],
    ];
    for (const [query, id] of cases) expect(top(index.search(query)), query).toBe(id);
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
      'is he looking for a job',
      'job interviews',
      'salary',
      'visa status',
      'what was his GPA',
      'health',
    ])
      expect(index.search(query).kind, query).toBe('none');
    // An email address is a question the page does answer, and so are words that only look
    // like those topics: residents' (citizen) reports, grading as a teaching assistant.
    expect(top(index.search('what is his email address'))).toBe('contact');
    expect(top(index.search('citizen reports of flooding'))).toBe('digital-twin');
    expect(top(index.search('did he grade exams as a TA'))).toBe('teaching');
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
