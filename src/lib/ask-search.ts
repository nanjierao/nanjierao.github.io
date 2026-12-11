// The search behind /ask (static mode): a typed question is matched against the stored questions,
// answers and keywords with MiniSearch (MIT; fuzzy and prefix matching), entirely in the browser.
// The page's script (src/scripts/ask.ts) and the unit tests (tests/unit/ask-search.test.ts) share
// this module, so what the tests check is what the page does. Nothing here stores or sends the
// query.
//
// Ranking: the question counts three times as much as the answer (a visitor asks a question, so a
// stored question that shares its words is the best sign), and among answers that pass the bar
// below, one whose question holds more of the visitor's words comes first.
//
// The bar ("covered"): the words of a query that carry its meaning (not "what", "is", "he" or
// Jimmy's name) must mostly be found in an item, at least one of them whole or as the start of a
// word (not only by a near-miss spelling). A query of only such small words ("who is he") must
// find all of them in the question itself. Otherwise the page says the question is not covered.
// So does a question about a topic facts.md §15 keeps off the site (NOT_HERE below): the page
// has no answer about those, and a word such as "phone" must not lead to an answer about phone
// barometers.
import MiniSearch from 'minisearch';

export interface AskDoc {
  id: string;
  q: string;
  a: string;
  keywords: string;
}

export interface AskHit {
  id: string;
  score: number;
}

export type AskOutcome =
  | { kind: 'empty' } // nothing typed yet
  | { kind: 'short' } // only fragments too short to match ("pu")
  | { kind: 'found'; hits: AskHit[] }
  | { kind: 'none' }; // not covered on this site

/** At most this many answers show for one question. */
export const MAX_HITS = 3;

/** Words left out of the index and of queries: they say nothing about the topic. */
const STOP = new Set(
  (
    'a an the is are was were be been being am do does did doing done of to in on at by for from ' +
    'with about into onto over and or but nor it its this that these those he his him himself she ' +
    'her they their them i me my mine you your we our us can could would should will shall may ' +
    'might must any some there here has have had having as so if than then also just tell please ' +
    'like know get got much many very more most one all not no yes up out let lets give say said ' +
    'anything something thing things kind sort really ever want wants'
  ).split(' '),
);

/** Words that are kept, so "who is he" finds "Who is Jimmy Rao…", but carry no topic. */
const WEAK = new Set(['what', 'who', 'whom', 'whose', 'where', 'when', 'why', 'how', 'which']);
/** Every answer is about Jimmy: his name says nothing about which one. */
const NAME = new Set(['jimmy', 'nanjie', 'rao', 'dr']);

const isWeak = (term: string) => WEAK.has(term) || NAME.has(term);

/** A light English stemmer, the same for the index and the query: "teaching" → "teach". */
export function stem(word: string): string {
  let term = word;
  if (term.length <= 3) return term;
  if (/i(?:es|ed)$/.test(term) && term.length > 4) return `${term.slice(0, -3)}y`;
  if (term.endsWith('ing') && term.length > 5) term = term.slice(0, -3);
  else if (term.endsWith('ed') && term.length > 4) term = term.slice(0, -2);
  else if (term.endsWith('s') && !/(?:ss|us|is)$/.test(term)) term = term.slice(0, -1);
  if (term.endsWith('e') && term.length > 4) term = term.slice(0, -1);
  return term;
}

/** One word as the index keeps it, or null for a word it leaves out. */
export function processTerm(word: string): string | null {
  const term = word
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]s$/, '')
    .replace(/['’]/g, '');
  if (!term || STOP.has(term)) return null;
  // Question words and the name are kept whole, so they stay recognizable as weak words.
  return isWeak(term) ? term : stem(term);
}

/** Words of a text, split at anything that is not a letter or a digit. */
export function tokenize(text: string): string[] {
  return text.split(/[^\p{L}\p{N}'’]+/u).filter(Boolean);
}

/** The processed words of a text. */
export function termsOf(text: string): string[] {
  return tokenize(text)
    .map(processTerm)
    .filter((term): term is string => term !== null);
}

/** Questions about what facts.md §15 keeps off the site: always "not covered", with the email. */
const NOT_HERE = new RegExp(
  [
    String.raw`\b(?:phone|cell|mobile|telephone)\s*(?:number|no\b|#)`,
    String.raw`\b(?:home|street|mailing|postal)\s+address`,
    String.raw`\b(?<!e-?mail\s)address\b`,
    String.raw`\bgpa\b|\b(?:his|jimmy'?s|nanjie'?s)\s+grades\b`,
    String.raw`\bvisas?\b|\bimmigra|\bgreen\s*card|\bwork\s*(?:authori[sz]ation|permit)|\bcitizenship\b`,
    String.raw`\bsalary|\bcompensation|\bwages?\b`,
    String.raw`\bhealth\b|\billness`,
    String.raw`\bjob\s*(?:search|hunt|market|offers?|interviews?)`,
    String.raw`\bwhere\s+(?:does|do|did)\s+(?:he|jimmy|nanjie)\s+live|\blives?\s+in\b|\bavailability\b`,
  ].join('|'),
  'i',
);

export interface AskIndex {
  search(query: string): AskOutcome;
}

/** Builds the index over the stored questions; `search` then answers a typed question. */
export function createAskIndex(docs: readonly AskDoc[]): AskIndex {
  const mini = new MiniSearch<AskDoc>({
    fields: ['q', 'keywords', 'a'],
    tokenize,
    processTerm,
    searchOptions: {
      boost: { q: 3, keywords: 2, a: 1 },
      prefix: (term) => term.length >= 3,
      fuzzy: (term) => (term.length >= 5 ? 0.2 : false),
      combineWith: 'OR',
    },
  });
  mini.addAll(docs as AskDoc[]);
  // The question and the keywords (other ways of asking it) count as the question.
  const qTerms = new Map(docs.map((doc) => [doc.id, new Set(termsOf(`${doc.q} ${doc.keywords}`))]));
  const allTerms = new Map(
    docs.map((doc) => [doc.id, new Set(termsOf(`${doc.q} ${doc.keywords} ${doc.a}`))]),
  );

  /** How a query term is found among a set of words: whole, as a word's start, or not. */
  const found = (term: string, words: Set<string>): 'whole' | 'start' | null => {
    if (words.has(term)) return 'whole';
    if (term.length >= 3) for (const word of words) if (word.startsWith(term)) return 'start';
    return null;
  };

  return {
    search(query: string): AskOutcome {
      const raw = tokenize(query);
      if (raw.length === 0) return { kind: 'empty' };
      if (NOT_HERE.test(query)) return { kind: 'none' };
      const terms = [...new Set(termsOf(query))];
      if (terms.length === 0) return { kind: 'short' };
      const strong = terms.filter((term) => !isWeak(term));
      const weak = terms.filter(isWeak);

      const ranked: Array<AskHit & { coverage: number; inQuestion: number }> = [];
      for (const result of mini.search(query)) {
        const id = String(result.id);
        const words = allTerms.get(id)!;
        const question = qTerms.get(id)!;
        let covered: boolean;
        let coverage = 1;
        if (strong.length > 0) {
          let credit = 0;
          let solid = false;
          for (const term of strong) {
            if (found(term, words)) {
              credit += 1;
              solid = true;
            } else if (result.queryTerms.includes(term)) credit += 0.5; // a near-miss spelling
          }
          coverage = credit / strong.length;
          covered = solid && coverage >= 0.5;
        } else {
          covered = weak.every((term) => question.has(term));
        }
        if (!covered) continue;
        const inQuestion = terms.filter((term) => question.has(term)).length;
        ranked.push({ id, score: result.score, coverage, inQuestion });
      }
      if (ranked.length === 0)
        return terms.every((term) => term.length < 3) ? { kind: 'short' } : { kind: 'none' };
      ranked.sort(
        (a, b) => b.coverage - a.coverage || b.inQuestion - a.inQuestion || b.score - a.score,
      );
      // Only answers as close as the first: as many of the visitor's words, and a score not far
      // below. A query of only small words points at one question, not three.
      const [best] = ranked;
      const hits = ranked
        .filter((hit) => hit.coverage === best!.coverage && hit.score >= best!.score * 0.2)
        .slice(0, strong.length > 0 ? MAX_HITS : 1)
        .map(({ id, score }) => ({ id, score }));
      return { kind: 'found', hits };
    },
  };
}
