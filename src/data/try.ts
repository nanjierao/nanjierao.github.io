// The "Try it" hub at /try/ (D109, redesign brief 09): every demo a visitor can open, in Jimmy's
// order, each with how long it takes, what data it runs on and what leaves the browser. The
// demos' addresses come from the builds' own `live` fields (src/content/builds/), so the
// LociVision Worker's address stays written in one place (D93). The words follow each build's
// datasheet; tests/unit/try-home.test.ts checks them against the builds and facts.md.
//
// Dec 11, 2026 (Jimmy: "改掉对不上的说明", make every description match what the demos do): the
// times were measured that day in an audit of the demos (the words each one shows, read at 230
// words a minute, plus its actions and loading; facts.md §7, "The Try it hub's times"), the two
// demos on the Worker say what their first load costs, and the hub opens with where to start.

export interface TryCard {
  id: string;
  title: string;
  /** What you do there: plain words first, a newcomer's sentence, then any specialist words. */
  what: string;
  /** Measured on Dec 11, 2026 (facts.md §7): reading at 230 words a minute, plus the actions. */
  time: string;
  /** What the first visit downloads before the demo can be used, where that is a real wait. */
  load?: string;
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

/**
 * For a visitor with no context (Jimmy, Dec 11, 2026: "这个也需要更多的引导"): the two demos that
 * take least and need nothing, each a link. Times as the cards give them.
 */
export const TRY_START: {
  label: string;
  parts: ReadonlyArray<{ text: string; href?: string }>;
} = {
  label: 'New here?',
  parts: [
    { text: 'Start with the ' },
    { text: 'sketch scenes', href: '/scenes/' },
    { text: ': about a minute each, with nothing to wait for or send. Then try ' },
    { text: 'PairAudit’s Lab 1', href: '/demos/pair-audit/' },
    { text: ', about three minutes.' },
  ],
};

/** The first load of the two demos on the Cloudflare Worker (measured Dec 11, 2026; facts.md §7). */
const WORKER_LOAD =
  'About 17 MB the first time (Python running in your browser): about 10 to 25 seconds on home broadband, about 9 seconds on later visits';

export const TRY_CARDS: readonly TryCard[] = [
  {
    id: 'pair-audit',
    title: 'PairAudit sandbox',
    what: 'Four labs on grounding: judge claims before and after an explanation, set one log against the joined timeline, watch shorthand drift, and check an AI reply clause by clause. A fifth tab has six figures from my own records.',
    time: 'About 3 minutes for Lab 1, 10 or more for all five tabs',
    data: 'Synthetic personas and logs; the figures are aggregate counts from my own records (N = 1)',
    leaves: 'Nothing: it runs in your browser',
    tryIt: { build: 'pair-audit' },
    built: '/builds/pair-audit/',
  },
  {
    id: 'locivision',
    title: 'LociVision',
    what: 'A home memory for where things are: pins on a floor plan with dated photo layers, and Claude’s proposals for what each photo shows, saved only when you confirm.',
    time: 'About 3 minutes after the first load',
    load: WORKER_LOAD,
    data: 'A made-up household and floor plan, with sample photos and records made in advance',
    leaves:
      'Nothing while you browse. A photo you choose to send goes through a Cloudflare Worker to Claude’s API, up to 10 photo readings per hour per IP address; the Worker keeps no photos',
    tryIt: { build: 'locivision' },
    built: '/builds/locivision/',
  },
  {
    id: 'fengshui-hci',
    title: 'Feng Shui × HCI: Spatial Reading',
    what: 'Claude looks at a room photo and writes cards about parts of it. Each card puts classical Chinese texts on the home (feng shui), quoted word for word, beside environmental-psychology and HCI studies, and none tells fortunes.',
    time: 'About 3 minutes to read the sample, longer to read every card',
    load: WORKER_LOAD,
    data: 'A sample room photo with a reading made in advance',
    leaves:
      'Nothing while you read. A room photo you choose to send, after a notice, goes through the same Worker to Claude’s API; the Worker keeps no photos',
    tryIt: { build: 'fengshui-hci' },
    built: '/builds/fengshui-hci/',
  },
  {
    id: 'cs-udt',
    title: 'CS-UDT flood digital twin',
    what: 'A planner dashboard and a zero-install citizen client: press Play and watch sensor readings, residents’ reports and social posts converge into confirmed events.',
    time: 'About 3 minutes, with a report filed',
    data: 'A simulated storm replay and synthetic community content',
    leaves: 'Nothing you enter. The map asks OpenStreetMap for its tiles',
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

/**
 * Ask (/ask/, D113) in one line under the cards, not as a card: Jimmy kept /ask out of the hub's
 * cards (D111), and it answers questions about the work rather than showing a piece of it.
 */
export const TRY_ASK: ReadonlyArray<{ text: string; href?: string }> = [
  { text: 'Questions about my work? ' },
  { text: 'Ask', href: '/ask/' },
  {
    text: ' finds the closest of its answers, written in advance, inside your browser; nothing you type is sent or saved.',
  },
];

/** Portals still being built (ComingSoon pages): named in one line under the cards, not shown as cards. */
export const TRY_LATER =
  'Still being built, so not here yet: Hands (hand-puppet storytelling in the browser) and Life & You (my dissertation’s method run on a sample person).';
