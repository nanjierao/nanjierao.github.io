// The "Try it" hub at /try/ (D109, redesign brief 09): every demo a visitor can open, in Jimmy's
// order, each with how long it takes, what data it runs on and what leaves the browser. The
// demos' addresses come from the builds' own `live` fields (src/content/builds/), so the
// LociVision Worker's address stays written in one place (D93). The words follow each build's
// datasheet; tests/unit/try.test.ts checks them against the builds and facts.md.

export interface TryCard {
  id: string;
  title: string;
  /** One sentence: what you do there. */
  what: string;
  /** Jimmy's estimate (redesign brief 09, Dec 9, 2026). */
  time: string;
  data: string;
  leaves: string;
  /** The demo: a build whose `live.href` it is, or an address on this site. */
  tryIt: { build: string } | { href: string };
  /** Where it is explained: a build page, or a section of this site. */
  built: string;
}

export const TRY_TITLE = 'Try it';

export const TRY_LEDE =
  'Demos you can open in your browser, with how long each takes, what data it runs on, and what, if anything, leaves your browser.';

export const TRY_CARDS: readonly TryCard[] = [
  {
    id: 'pair-audit',
    title: 'PairAudit sandbox',
    what: 'Four labs on grounding: judge claims before and after an explanation, set one log against the joined timeline, watch shorthand drift, and check an AI reply clause by clause. A fifth tab has six figures from my own records.',
    time: 'About 2 minutes',
    data: 'Synthetic personas and logs; the figures are aggregate counts from my own records (N = 1)',
    leaves: 'Nothing: it runs in your browser',
    tryIt: { build: 'pair-audit' },
    built: '/builds/pair-audit/',
  },
  {
    id: 'locivision',
    title: 'LociVision',
    what: 'A home memory for where things are: pins on a floor plan with dated photo layers, and Claude’s proposals for what each photo shows, saved only when you confirm.',
    time: 'About 2 minutes',
    data: 'A made-up household and floor plan, with sample photos and records made in advance',
    leaves:
      'Nothing while you browse. A photo you choose to send goes through a Cloudflare Worker to Claude’s API; the Worker keeps no photos',
    tryIt: { build: 'locivision' },
    built: '/builds/locivision/',
  },
  {
    id: 'fengshui-hci',
    title: 'Feng Shui × HCI: Spatial Reading',
    what: 'A reading of one photo of a room, set beside classical Chinese texts on the home and beside environmental-psychology and HCI research.',
    time: 'About 2 minutes',
    data: 'A sample room photo with a reading made in advance',
    leaves:
      'Nothing while you read. A room photo you choose to send, after a one-time notice, goes through the same Worker to Claude’s API; the Worker keeps no photos',
    tryIt: { build: 'fengshui-hci' },
    built: '/builds/fengshui-hci/',
  },
  {
    id: 'cs-udt',
    title: 'CS-UDT flood digital twin',
    what: 'A planner dashboard and a zero-install citizen client: press Play and watch sensor readings, residents’ reports and social posts converge into confirmed flood events.',
    time: 'About 2 minutes',
    data: 'A simulated storm replay and synthetic community content',
    leaves: 'Nothing: this copy has no server',
    tryIt: { href: '/demos/csudt/' },
    built: '/builds/cs-udt/',
  },
  {
    id: 'scenes',
    title: 'Eleven sketch scenes',
    what: 'Line drawings of how AI learns about people and places, each with a step to try and, where it comes from a study, that study’s results.',
    time: 'About 1 minute each',
    data: 'Made-up examples, with the published studies’ results',
    leaves: 'Nothing: it runs in your browser',
    tryIt: { href: '/scenes/' },
    built: '/scenes/#how-made',
  },
];

/** Portals still being built (ComingSoon pages): named in one line under the cards, not shown as cards. */
export const TRY_LATER =
  'Still being built, so not here yet: Ask (questions about my work, answered from a reviewed library), Hands (hand-puppet storytelling in the browser) and Life & You (my dissertation’s method run on a sample person).';
