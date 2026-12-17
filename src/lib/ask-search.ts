// The search behind /ask (static mode): a typed question is matched against the stored questions,
// answers and keywords with MiniSearch (MIT; fuzzy and prefix matching), entirely in the browser.
// The page's script (src/scripts/ask.ts) and the unit tests (tests/unit/ask-search.test.ts) share
// this module, so what the tests check is what the page does. Nothing here stores or sends the
// query.
//
// The bar ("covered"): the words of a query that carry its meaning (its strong words: not "what",
// "is", "he", "work" or Jimmy's name) must mostly be found in an item, at least one of them whole
// or as the start of a word (not only by a near-miss spelling). A query of only small words ("who
// is he") must find all of them in the question itself.
//
// Ranking, among the answers that pass the bar, by the question first (a visitor asks a question,
// and a stored question that shares its words is the best sign): the most strong words found in
// the stored question or its keywords; then the query's question words ("where", "who") found
// there; then how much of the stored question the query holds; then how much of the query the
// item holds; then MiniSearch's score, which counts the question three times as much as the
// answer and is asked only with the strong words, so "what" ranks nothing. Only answers that match
// the question as well as the first are shown.
//
// When no answer passes, the query is tried against the titles of the site's pages (`pages`):
// "LociVision" has no stored answer, but it has a page, so the page says that much and links it.
// Only when neither fits does it say the question is not covered on this site. So does a
// question about a topic facts.md §15 keeps off the site (NOT_HERE below): the page has no
// answer about those, and a word such as "phone" must not lead to an answer about phone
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

/** A page of the site, for the fallback: its address, title and other words for it. */
export interface AskPage {
  href: string;
  title: string;
  /** Other words that name it (a build's address, "fengshui-hci"): matched, never shown. */
  terms: string;
}

export type AskOutcome =
  | { kind: 'empty' } // nothing typed yet
  | { kind: 'short' } // only fragments too short to match ("pu")
  | { kind: 'found'; hits: AskHit[] }
  | { kind: 'pages'; pages: AskPage[] } // no stored answer, but pages whose titles match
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
    'anything something thing things kind sort really ever want wants go goes went gone going'
  ).split(' '),
);

/** Words that are kept, so "who is he" finds "Who is Jimmy Rao…", but carry no topic. */
const WEAK = new Set(['what', 'who', 'whom', 'whose', 'where', 'when', 'why', 'how', 'which']);
/** The question words that say what kind of answer is wanted; "what" and "which" start most. */
const INTENT = new Set(['who', 'whom', 'whose', 'where', 'when', 'why', 'how']);
/** Every answer is about Jimmy: his name says nothing about which one. */
const NAME = new Set(['jimmy', 'nanjie', 'rao', 'dr']);
/** Words every answer could take ("his work"): kept, as stems, but they carry no topic. */
const GENERIC = new Set(['work']);

const isWeak = (term: string) => WEAK.has(term) || NAME.has(term) || GENERIC.has(term);

const isStrong = (term: string) => !isWeak(term);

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

/**
 * Questions about what facts.md §15 keeps off the site: always "not covered", with the email.
 * Since D117 (Jimmy, Dec 17, 2026) the questions that his status line answers find the answer
 * `availability`, in his own words; the rest of §15 stays off the site.
 */
const NOT_HERE = new RegExp(
  [
    String.raw`\b(?:phone|cell|mobile|telephone)\s*(?:number|no\b|#)`,
    // "Address" alone is also a verb ("how does his work address privacy?") and "his email
    // address" is answered, so only a place's address is declined.
    String.raw`\b(?:his|jimmy'?s|nanjie'?s|home|house|street|mailing|postal|physical)\s+address`,
    String.raw`\bgpa\b|\b(?:his|jimmy'?s|nanjie'?s)\s+grades\b`,
    String.raw`\bimmigra|\bgreen\s*card|\bcitizenship\b`,
    String.raw`\bsalary|\bcompensation|\bwages?\b`,
    String.raw`\bhealth\b|\billness`,
    String.raw`\bjob\s*(?:offers?|interviews?)`,
    String.raw`\bwhere\s+(?:does|do|did)\s+(?:he|jimmy|nanjie)\s+live|\blives?\s+in\b`,
    // Where he comes from or is based: location stays off the site (content rule 3).
    String.raw`\bwhere\s+(?:is|was|does|did)\s+(?:he|jimmy|nanjie)\s+(?:from|based|located|come\s+from|grow\s+up)\b|\bhometown\b|\bnationality\b`,
  ].join('|'),
  'i',
);

export interface AskIndex {
  search(query: string): AskOutcome;
}

/** How many pages the fallback names at most. */
export const MAX_PAGES = 3;

/**
 * Builds the index over the stored questions, and over the titles of `pages` for the fallback;
 * `search` then answers a typed question.
 */
export function createAskIndex(docs: readonly AskDoc[], pages: readonly AskPage[] = []): AskIndex {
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
  // The stored question's own strong words, to see how much of it a query holds.
  const qOwn = new Map(docs.map((doc) => [doc.id, [...new Set(termsOf(doc.q))].filter(isStrong)]));
  const allTerms = new Map(
    docs.map((doc) => [doc.id, new Set(termsOf(`${doc.q} ${doc.keywords} ${doc.a}`))]),
  );
  const pageTerms = pages.map((page) => new Set(termsOf(`${page.title} ${page.terms}`)));

  /** How a query term is found among a set of words: whole, as a word's start, or not. */
  const found = (term: string, words: Set<string>): 'whole' | 'start' | null => {
    if (words.has(term)) return 'whole';
    if (term.length >= 3) for (const word of words) if (word.startsWith(term)) return 'start';
    return null;
  };

  /** Strong words found whole or as a word's start, near misses at half: the share of them. */
  const coverageOf = (strong: string[], words: Set<string>, nearMisses: string[] = []) => {
    let credit = 0;
    let solid = false;
    for (const term of strong) {
      if (found(term, words)) {
        credit += 1;
        solid = true;
      } else if (nearMisses.includes(term)) credit += 0.5;
    }
    return { coverage: credit / strong.length, solid };
  };

  /** The pages whose titles hold the query's strong words, best first. */
  const pagesFor = (strong: string[]): AskPage[] => {
    if (strong.length === 0) return [];
    return pages
      .map((page, index) => ({ page, ...coverageOf(strong, pageTerms[index]!) }))
      .filter(({ coverage, solid }) => solid && coverage >= 0.5)
      .sort((a, b) => b.coverage - a.coverage)
      .slice(0, MAX_PAGES)
      .map(({ page }) => page);
  };

  return {
    search(query: string): AskOutcome {
      const raw = tokenize(query);
      if (raw.length === 0) return { kind: 'empty' };
      if (NOT_HERE.test(query)) return { kind: 'none' };
      const terms = [...new Set(termsOf(query))];
      if (terms.length === 0) return { kind: 'short' };
      const strong = terms.filter(isStrong);
      const weak = terms.filter(isWeak);
      // MiniSearch is asked with the strong words alone when there are any, so that "what" or
      // "work", which most questions hold, ranks nothing.
      const asked =
        strong.length > 0
          ? raw.filter((word) => {
              const term = processTerm(word);
              return term !== null && isStrong(term);
            })
          : raw;

      const ranked: Array<
        AskHit & {
          coverage: number;
          strongInQ: number;
          weakInQ: number;
          share: number;
        }
      > = [];
      for (const result of mini.search(asked.join(' '))) {
        const id = String(result.id);
        const words = allTerms.get(id)!;
        const question = qTerms.get(id)!;
        let covered: boolean;
        let coverage = 1;
        if (strong.length > 0) {
          // A query word MiniSearch matched only by a near-miss spelling counts half.
          const near = coverageOf(strong, words, result.queryTerms);
          coverage = near.coverage;
          covered = near.solid && coverage >= 0.5;
        } else {
          covered = weak.every((term) => question.has(term));
        }
        if (!covered) continue;
        const own = qOwn.get(id)!;
        ranked.push({
          id,
          score: result.score,
          coverage,
          // A word found whole counts 1, as a word's start ("teach" in "teachers") half.
          strongInQ: strong.reduce((sum, term) => {
            const how = found(term, question);
            return sum + (how === 'whole' ? 1 : how === 'start' ? 0.5 : 0);
          }, 0),
          weakInQ: weak.filter((term) => INTENT.has(term) && question.has(term)).length,
          share: own.length ? own.filter((term) => strong.includes(term)).length / own.length : 0,
        });
      }
      // An item that shares none of the query's strong words with its question has to hold all
      // of them in its answer: "his name in Chinese" is not about the answer that says "name".
      const best = ranked.reduce((top, hit) => Math.max(top, hit.strongInQ), 0);
      if (best === 0)
        ranked.splice(0, ranked.length, ...ranked.filter((hit) => hit.coverage === 1));
      if (ranked.length === 0) {
        if (terms.every((term) => term.length < 3)) return { kind: 'short' };
        const named = pagesFor(strong);
        return named.length > 0 ? { kind: 'pages', pages: named } : { kind: 'none' };
      }
      ranked.sort(
        (a, b) =>
          b.strongInQ - a.strongInQ ||
          b.weakInQ - a.weakInQ ||
          b.share - a.share ||
          b.coverage - a.coverage ||
          b.score - a.score,
      );
      // Only answers as close as the first: as many of the query's strong words in their
      // question, as much of the query in the whole item, and a score not far below. A query of
      // only small words points at one question, not three.
      const [first] = ranked;
      const hits = ranked
        .filter(
          (hit) =>
            hit.strongInQ === first!.strongInQ &&
            hit.coverage >= first!.coverage &&
            hit.score >= first!.score * 0.2,
        )
        .slice(0, strong.length > 0 ? MAX_HITS : 1)
        .map(({ id, score }) => ({ id, score }));
      return { kind: 'found', hits };
    },
  };
}
