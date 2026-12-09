// The home page's three layers (D109, redesign brief 02): what a visitor takes in within ten
// seconds (the intro strip, its core claim and three pieces of evidence), within a minute (the
// research in brief and three featured builds) and within ten minutes (one sketch scene, Recent,
// GitHub). The words live here so tests/unit/home.test.ts can check every number against
// content/facts.md; the count of papers is the publication list's own.

/** One piece of evidence under the core claim: a claim shown in its source (Claim.astro). */
export interface Evidence {
  id: string;
  claim: string;
  /** The card's sentence: what the source shows. */
  card: string;
  source: { label: string; href: string };
}

/** The listed peer-reviewed papers, counted as /publications/ counts them. */
export interface PaperCount {
  count: number;
  firstAuthored: number;
  from: number;
  to: number;
}

export function evidence(papers: PaperCount): Evidence[] {
  return [
    {
      id: 'papers',
      claim: `${papers.count} peer-reviewed papers`,
      card: `${papers.firstAuthored} of them first-authored, ${papers.from}–${papers.to}.`,
      source: { label: 'Publications', href: '/publications/' },
    },
    {
      id: 'studies',
      claim: 'Dissertation studies with 35 and 32 students',
      card: 'Study 1: transcripts of 35 college students tutored by an LLM that asked about their interests. Study 2 (IEEE ICALT 2026): an LLM read the interests of 32 students from their browsing history and social media posts.',
      source: { label: 'Interest identification', href: '/research/interest-identification/' },
    },
    {
      id: 'award',
      claim: 'Best Paper Mention, DTRUE 2026',
      card: 'For the CS-UDT flood digital twin paper, with Jatin Verma and Ava Prator, on Nov 20, 2026.',
      source: { label: 'Honors on my CV', href: '/cv/#cv-honors' },
    },
  ];
}

/** Layer 2: three featured builds, each with its demos and the pages that explain them. */
export interface Featured {
  id: string;
  title: string;
  text: string;
  /** Cards of the "Try it" hub (src/data/try.ts) this card's links come from, in order. */
  parts: readonly string[];
}

export const FEATURED_TITLE = 'Featured builds';

export const FEATURED: readonly Featured[] = [
  {
    id: 'pair-audit',
    title: 'PairAudit',
    text: 'A local evaluation suite and a four-lab sandbox. It joins AI chat logs with my own records across 18 data streams to see what the chat log alone misses.',
    parts: ['pair-audit'],
  },
  {
    id: 'locivision',
    title: 'LociVision and the spatial reading',
    text: 'A home memory for where things are, and a reading of one room photo beside classical Chinese texts on the home and HCI research. Claude reads a photo only when you send one.',
    parts: ['locivision', 'fengshui-hci'],
  },
  {
    id: 'cs-udt',
    title: 'CS-UDT flood digital twin',
    text: 'A crowd-sourced digital twin for hurricane flooding: a sensor anomaly, a resident’s report and a social post in the same map cell confirm a flood event.',
    parts: ['cs-udt'],
  },
];

/** Layer 3: the one sketch scene the home page shows (D109); /scenes/ has all of them. */
export const HOME_SCENE = 'tracker';
