// The home page's three layers (D109, redesign brief 02): what a visitor takes in within ten
// seconds (the intro strip, its core claim and three pieces of evidence), within a minute (the
// research in brief and the featured builds) and within ten minutes (Recent, GitHub). Since
// D111 the sketch scenes, all eleven, come right after the intro strip. The words live here so tests/unit/home.test.ts can check every number against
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
      card: 'Study 1 reads the transcripts of 35 college students whose AI tutor asked about their interests. Study 2, published at IEEE ICALT 2026, let an AI read 32 students’ browsing history and social posts, and each student checked what it found.',
      source: { label: 'Interest identification', href: '/research/interest-identification/' },
    },
    {
      id: 'award',
      claim: 'Best Paper Mention, DTRUE 2026',
      card: 'For our paper on a design framework for crowd-sourced urban digital twins, with CS-UDT, its flood prototype. Written with Jatin Verma and Ava Prator; presented Nov 20, 2026.',
      source: { label: 'Honors on my CV', href: '/cv/#cv-honors' },
    },
  ];
}

/** Layer 2: the featured builds, each with its demos and the pages that explain them. */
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
    id: 'locivision',
    title: 'LociVision and the spatial reading',
    text: 'You know it’s somewhere at home. LociVision remembers where. Its spatial reading sets a room photo beside classical Chinese texts on the home (feng shui) and beside HCI research. Claude sees a photo only when you send one.',
    parts: ['locivision', 'fengshui-hci'],
  },
  {
    id: 'cs-udt',
    title: 'CS-UDT flood digital twin',
    text: 'A flood map that waits for three signals in the same map cell: a sensor anomaly, a resident’s report and a social post. Watch a simulated hurricane replay, then file a report of your own.',
    parts: ['cs-udt'],
  },
  {
    // D122 (Jimmy, Dec 31, 2026): version 3.0, beside the other two.
    id: 'sweet-hop',
    title: 'Sweet Hop, a 3D clay bakery game',
    text: 'I built this game so my four-year-old could play in the backseat, with no ads and no dead ends. Then she and my wife compared it with Pango Bakery, the game that inspired it, and mine looked flat. So I rebuilt it in 3D.',
    parts: ['sweet-hop'],
  },
];
