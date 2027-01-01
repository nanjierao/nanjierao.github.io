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
//
// Dec 17, 2026 (Jimmy): Ask (/ask/, D113) joins the hub as its last card, after the demos;
// it was one line under the cards before (D111).
//
// Dec 31, 2026 (Jimmy; D122): Sweet Hop 3.0 joins after CS-UDT, timed that day with the game's own
// simulation (facts.md §7).

export interface TryCard {
  id: string;
  title: string;
  /** What you do there: plain words first, a newcomer's sentence, then any specialist words. */
  what: string;
  /** Measured (facts.md §7): reading at 230 words a minute, plus the actions. */
  time: string;
  /** What the first visit downloads before the demo can be used, where that is a real wait. */
  load?: string;
  data: string;
  leaves: string;
  /** The demo: a build whose `live.href` it is, or an address on this site. */
  tryIt: { build: string } | { href: string };
  /** Where it is explained: a build page, or a section of this site. */
  built: string;
  /** The second link's words, where the page it leads to is not a build page. */
  builtLabel?: string;
}

export const TRY_TITLE = 'Try it';

export const TRY_LEDE =
  'Demos you can open in your browser, with how long each takes, what data it runs on, and what, if anything, leaves your browser.';

/**
 * For a visitor with no context (Jimmy, Dec 11, 2026: "这个也需要更多的引导"): the two demos that
 * take least time and no first load, each a link. Times as the cards give them.
 */
export const TRY_START: {
  label: string;
  parts: ReadonlyArray<{ text: string; href?: string }>;
} = {
  label: 'New here?',
  parts: [
    { text: 'Start with the ' },
    { text: 'sketch scenes', href: '/scenes/' },
    { text: ': about a minute each, with nothing to wait for or send. Then try the ' },
    { text: 'CS-UDT flood digital twin', href: '/demos/csudt/' },
    { text: ' in three steps (watch a storm, file a report, watch again), about three minutes.' },
  ],
};

/** The first load of the two demos on the Cloudflare Worker (measured Dec 11, 2026; facts.md §7). */
const WORKER_LOAD =
  'About 17 MB the first time (Python running in your browser): about 10 to 25 seconds on home broadband, about 9 seconds on later visits';

export const TRY_CARDS: readonly TryCard[] = [
  {
    id: 'locivision',
    title: 'LociVision',
    what: 'Can’t find something you know you own? A home memory for where things are: pins on a floor plan with dated photo layers, and Claude’s proposals for what each photo shows, saved only when you confirm.',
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
    what: 'Claude looks at a room photo and writes cards about parts of it. Each card leads with a one-sentence takeaway in plain words; under “Basis & sources” it quotes classical Chinese texts on the home (feng shui) word for word, beside environmental-psychology and HCI studies, and none tells fortunes.',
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
    // D122. The time: each of the 12 levels, played in the game's own simulation with a pause of
    // 1.5 to 4 seconds before every tap, takes 31 to 63 seconds.
    id: 'sweet-hop',
    title: 'Sweet Hop: a 3D clay bakery contraption game',
    what: 'I built this game for my four-year-old daughter. Pick a pastry, tap Bake!, then tap each contraption that carries it to the shop. No reading needed, and no way to lose.',
    time: 'About 1 minute a level, by taps or clicks (no keyboard controls)',
    load: 'About 9 MB the first time, then about 0.9 MB of music for each new kitchen theme',
    data: '12 levels, 17 clay models and 5 tunes; nothing about you',
    leaves: 'Nothing: the game only downloads its own files, from GitHub Pages',
    tryIt: { build: 'sweet-hop' },
    built: '/builds/sweet-hop/',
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
  {
    // Jimmy, Dec 17, 2026: a card of its own. Measured that day: picking or typing a question takes
    // about 10 seconds, and its answer, 11 to 110 words, 3 to 29 seconds at 230 words a minute.
    id: 'ask',
    title: 'Ask about my work',
    what: 'Got a question about my research, builds or teaching? Type it or pick one, and get a short answer written in advance from this site’s own pages, with links to the pages its facts come from.',
    time: 'About 1 minute for two or three questions',
    data: 'Answers written in advance from this site’s pages; no AI model answers',
    leaves: 'Nothing: your question is matched in your browser and is not sent or saved',
    tryIt: { href: '/ask/' },
    built: '/ask/#ask-all-title',
    builtLabel: 'All the answers',
  },
];

/** Portals still being built (ComingSoon pages): named in one line under the cards, not shown as cards. */
export const TRY_LATER =
  'Still being built, so not here yet: Hands (hand-puppet storytelling in the browser) and Life & You (my dissertation’s method run on a sample person).';
