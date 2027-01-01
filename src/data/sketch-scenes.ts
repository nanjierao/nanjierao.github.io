// Words and structure of the sketch scenes (D68, D73, D75, D76, D89, D94, D109): all eleven are on
// /scenes/, seven on learners, hands, a city and a home, and four teacher scenes; the home page
// shows the first of them, and /research/teacher-support/ lists the teacher scenes and links each
// to its place on /scenes/. Every statement comes from
// content/facts.md (§5.1, §5.3, §5.4, §5.5, §7, §5.8); tests/unit/learners-teachers.test.ts reads
// every string here and checks its numbers against that file. The line drawings are in
// sketch-drawings.ts. Interests, records, reports, posts, students and stories shown in the
// scenes are made up, and each scene says so.
//
// Results that follow the visitor (Jimmy, Dec 11, 2026: "让结果跟着访客变"): three scenes ask for a
// guess, or a sorting, before they show the study's answer, and say whether the visitor's matched;
// the judging scenes put the visitor's own count beside the study's. Every answer they compare
// with is a result the scene already shows, or the scene's own made-up example.

export type SceneId =
  | 'tracker'
  | 'dorm'
  | 'dining'
  | 'puppet'
  | 'reuptake'
  | 'city'
  | 'home'
  | 'views'
  | 'pris'
  | 'zoom'
  | 'context';

export const SKETCH_SUBTITLE =
  'Each scene shows where the data comes from, what the system builds from it, and who checks it.';

export interface SceneGroup {
  label: string;
  scenes: SceneId[];
}

/**
 * The scene buttons of /scenes/, grouped by what is being observed. The teacher scenes are one
 * per teacher-facing paper, and for PRIS two, its in-person pilot with a Kinect and then the
 * study on Zoom that the paper reports (D73, D75); they joined the others in D76, on the home
 * page until D109 moved all eleven to /scenes/. The
 * hands are the puppet's and, since D89, a storyteller's own, for Hands as Narrators. Home, since
 * D94, is LociVision's made-up garage shelf.
 */
export const SCENE_GROUPS: SceneGroup[] = [
  { label: 'Learners', scenes: ['tracker', 'dorm', 'dining'] },
  { label: 'Hands', scenes: ['puppet', 'reuptake'] },
  { label: 'City', scenes: ['city'] },
  { label: 'Home', scenes: ['home'] },
  { label: 'Teachers', scenes: ['views', 'pris', 'zoom', 'context'] },
];

/** The teacher scenes, which the teacher support page lists with a link to each (D76). */
export const TEACHER_SCENES: SceneId[] = SCENE_GROUPS.find(
  (group) => group.label === 'Teachers',
)!.scenes;

/** The teacher support page's words above that list. */
export const TEACHER_SCENES_NOTE =
  'The sketch scenes for this work are on the scenes page, beside the scenes for learners, hands, a city and a home. Each link opens its scene there.';

export type Glyph =
  | 'search'
  | 'click'
  | 'scroll'
  | 'gaze'
  | 'laptop'
  | 'phone'
  | 'camera'
  | 'chip'
  | 'sensor'
  | 'post'
  | 'fish'
  | 'sprout'
  | 'wave'
  | 'mic'
  | 'pin'
  | 'card'
  | 'clock'
  | 'runner'
  | 'play'
  | 'drag'
  | 'keys'
  | 'cans'
  | 'glove'
  | 'cord';

export interface Entry {
  glyph: Glyph;
  name: string;
  why: string;
  /**
   * The sample answer, shown where the visitor gives none: "yes" or "no" for a row the visitor
   * confirms or rejects (judge, find), and for a row the visitor sorts, the kind it was written
   * for (sort).
   */
  sample?: string;
}

export interface Step {
  /** One caption line. */
  line: string;
  /** Region of the drawing that this step draws. */
  draw?: number;
  /** Anchor in the drawing that data cards leave from, toward the panel. */
  flyFrom?: string;
  /** One card is stopped on the way: a sample that is not passed on. */
  filtered?: boolean;
  /** Rows of the panel that appear in this step. The tracker scene's label row comes after
   *  its entries, so its index is the number of entries. */
  reveal?: number[];
}

export interface Result {
  /** The number, set large. Left out for a plain sentence. */
  big?: string;
  text: string;
}

/** Tracker scene: the visitor answers the pop-up, and the answer labels the record. */
export interface AnswerTask {
  kind: 'answer';
  prompt: string;
  question: string;
  options: Array<{ value: 'yes' | 'no'; label: string; outcome: string }>;
  /** Name of the record's label row, and its text before an answer. */
  row: { name: string; waiting: string };
  sample: 'yes' | 'no';
  sampleNote: string;
}

/** Dorm and dining-hall scenes: the visitor confirms or rejects each proposed interest. */
export interface JudgeTask {
  kind: 'judge';
  prompt: string;
  yes: string;
  no: string;
  /** "{n}", "{total}" and "{pct}" (n of total, as a percentage) are filled in from the visitor's
   *  marks; the study's share for the same source stands beside them. */
  tally: string;
  sampleNote: string;
}

/** Puppet scene: one tap turns the puppet, and the character on screen turns with it. */
export interface TurnTask {
  kind: 'turn';
  prompt: string;
  button: string;
  /** Status for the two facings, starting with the first. */
  facing: [string, string];
}

/** City scene: the visitor switches channels off and on and sees what the cell loses. */
export interface ToggleTask {
  kind: 'toggle';
  prompt: string;
  /** One per entry of the panel, in the same order; `part` names its lines in the drawing. */
  channels: Array<{ part: string; label: string }>;
  /** What the cell shows with three, two, one and no channel, in that order. */
  verdicts: [Verdict, Verdict, Verdict, Verdict];
  off: string;
}

export interface Verdict {
  label: string;
  text: string;
}

/**
 * Teacher scenes and the Hands as Narrators scene: the visitor picks one option, and the drawing
 * and the outcome follow it. The drawing's shapes for an option carry the part `pick-<value>`.
 */
export interface ChooseTask {
  kind: 'choose';
  prompt: string;
  /** Legend of the options. */
  question: string;
  options: Array<{ value: string; label: string; outcome: string }>;
  /** The option shown before the visitor picks one, and without JavaScript. */
  sample: string;
  sampleNote: string;
  /**
   * Ask before revealing (Dec 11, 2026): the legend asks the visitor to guess, and "Check my
   * guess" (or Enter on an option) takes the option picked as the guess, so moving through the
   * options with the arrow keys guesses nothing. The scene then says whether the guess matches
   * the study's answer. Later picks show each option's outcome, as before.
   */
  guess?: Guess;
}

export interface Guess {
  /** The option the study's result names. */
  answer: string;
  /** What the scene says after the guess, for each option the visitor may pick first. */
  said: Record<string, string>;
  /** Said where nobody guessed: without JavaScript, and after "Show all". */
  shown: string;
  /** The options' outcome lines carry the study's numbers, so they wait for the guess. */
  outcomesAfter: boolean;
  /**
   * Every option's count, shown together with the results once the guess is made, the guess
   * marked in words (the audit's proposal: "the visitor's pick beside the five counts").
   */
  counts?: { caption: string; of: number; values: Record<string, number> };
}

/**
 * Staff-room scene (Dec 11, 2026): the visitor sorts each of the scene's made-up examples into
 * one of the paper's three kinds of context, and sees how many match the kind each example was
 * written for. The drawing's parts `pick-<value>` show the kinds the visitor has used.
 */
export interface SortTask {
  kind: 'sort';
  prompt: string;
  kinds: Array<{ value: string; label: string }>;
  /** "{n}" and "{total}" are filled in from the visitor's sorting. */
  tally: string;
  /** Before the kind an example was written for, under it once all are sorted. */
  written: string;
  sampleNote: string;
}

/**
 * Home scene (D94): two steps. The visitor confirms or discards each thing Claude proposes from a
 * new photo, the panel's entries (as in a judge task): a confirmed proposal's dashed box turns
 * solid, as the drawing's parts `draft-<i>` and `saved-<i>` follow entry i's mark. And they pick
 * something to find, and the drawing and the outcome show where the record puts it (as in a
 * choose task, with parts `pick-<value>`). The results come once both are done, in either order.
 */
export interface FindTask {
  kind: 'find';
  prompt: string;
  find: Omit<ChooseTask, 'kind' | 'prompt' | 'guess'>;
  review: Omit<JudgeTask, 'kind' | 'prompt'> & {
    /** The proposal the scene's own result calls wrong, and what it says once the review is
     *  done, as the visitor saved or discarded it (Dec 11, 2026). */
    wrong: { entry: number; saved: string; discarded: string };
  };
}

export type Task =
  AnswerTask | JudgeTask | TurnTask | ToggleTask | ChooseTask | FindTask | SortTask;

export interface Scene {
  id: SceneId;
  /** Button label: a place and a thing. */
  label: string;
  heading: string;
  /** Marks a scene that shows a prototype, made-up people, or a simulation. */
  badge?: string;
  /** Text alternative of the finished drawing. */
  alt: string;
  steps: Step[];
  panel: { title: string; empty: string; entries: Entry[] };
  task: Task;
  /** Shown once the visitor has done the hands-on step. */
  results: Result[];
  /** Results stay hidden behind this line until then. */
  locked: string;
  /** The subtitle's three questions, answered for this scene. */
  summary: { data: string; builds: string; checkedBy: string };
  source: string;
  note: string;
  /** The published paper the scene comes from (an id in src/content/publications.yaml). */
  paper?: string;
  /** A build with a demo to try, where the scene has no paper (an id in src/content/builds). */
  build?: string;
  /** The build the paper's study ran on (an id in src/content/builds), linked after the paper. */
  platform?: string;
}

export const SUMMARY_LABELS = {
  data: 'Data from',
  builds: 'It builds',
  checkedBy: 'Checked by',
} as const;

/** Fixed words of the controls. */
export const CONTROLS = {
  scenes: 'Scenes',
  /** The cue before the scene buttons. */
  pick: 'Pick a scene',
  /** The rest of the line over the scene buttons (Dec 11, 2026: "需要更多的引导"): what happens
   *  next, for a visitor who arrives with no context. Every drawing takes less than half a
   *  minute at its normal speed (tests/unit/learners-teachers.test.ts adds them up). */
  guide:
    'it draws itself in under half a minute, then it is your turn. Nothing you pick leaves this browser.',
  /** Before a scene's reference. */
  paper: 'Paper:',
  /** Before a scene's build, where it has a demo instead of a paper (D94). */
  build: 'Try it:',
  /** Before the build a paper's study ran on, after the paper. */
  platform: 'Platform:',
  replay: 'Replay',
  /** Ends the drawing and keeps the step for the visitor (Dec 11, 2026); "Show all" also fills
   *  in sample answers and opens the results. */
  skipDrawing: 'Skip drawing',
  /** Takes the option picked as the visitor's guess (Dec 11, 2026). */
  check: 'Check my guess',
  /** Beside the count of the option the visitor guessed. */
  yourGuess: 'your guess',
  showAll: 'Show all',
  /** Under a scene's results: the next scene, by its button's label. */
  next: 'Next scene',
  /** Under the last scene's results. */
  first: 'First scene',
  /** Read with the button of a scene whose step the visitor has done. */
  done: 'Step done',
  yourTurn: 'Your turn',
  story: 'What the drawing shows',
  on: 'on',
  off: 'off',
  /** Read out after "Show all". */
  shown: 'The whole scene is shown.',
  /** The link past the scenes, where the page shows all of them at once (no JavaScript). */
  skip: 'Skip the scenes',
} as const;

/** The dorm scene's confirmed interests stay in the learner model when the dining-hall scene opens. */
export const CARRIED = {
  title: 'Already in the learner model, from browsing history',
  also: 'Also in the learner model, from browsing history.',
  both: {
    big: '38.2%',
    text: 'of each student’s validated interests, on average: confirmed interests the two sources added that were missing from the self-report form (dissertation, p. 122).',
  } satisfies Result,
  bothLocked: 'Do the dorm scene as well to see what the two sources add together.',
} as const;

const LEARNER_SOURCE =
  'Sample student, synthetic. Numbers from the dissertation’s records study (2026), 32 participants after data-quality screening.';

const LEARNER_NOTE =
  'The student, the interests and the records in this scene are made up for illustration. Privacy protocol in the study: participant self-curation, sensitive-content filtering, non-retention.';

/** What the Hands as Narrators scene says to a guess other than the study's answer. */
function missedReason(label: string): string {
  return `You guessed ${label}. In the study, the most common reason was Forgot details: 249 of 397 episodes.`;
}

export const SCENES: Scene[] = [
  {
    id: 'tracker',
    label: 'Desk, browser',
    heading: 'Clicks, scrolls, searches and gaze in a browser',
    badge: 'Prototype',
    alt: 'Line drawing: a learner sits at a desk with a computer and a webcam, under a wall clock. A magnified view of the web page shows a pointer, a scroll arrow and a ring where the learner is looking. A small pop-up sits on the screen.',
    steps: [
      { line: 'A desk with a computer and a webcam.', draw: 0 },
      { line: 'A learner reads on the web.', draw: 1 },
      {
        line: 'A browser extension, the Tracker Toolbox, logs clicks, scrolls and searches, and follows gaze through the webcam with WebGazer.js.',
        draw: 2,
      },
      {
        line: 'It maps each record to the page content it touched.',
        flyFrom: 'lens',
        reveal: [0, 1, 2, 3],
      },
      {
        line: 'Once a minute, a pop-up asks the learner about that minute.',
        draw: 3,
        reveal: [4],
      },
      { line: 'The learner’s answer labels that minute of the record.' },
    ],
    panel: {
      title: 'One minute of the record',
      empty: 'Nothing logged yet.',
      entries: [
        { glyph: 'search', name: 'Search', why: 'typed “how do suspension bridges stay up”' },
        { glyph: 'click', name: 'Click', why: 'opened an article about suspension bridges' },
        { glyph: 'scroll', name: 'Scroll', why: 'reached the part about the main cables' },
        { glyph: 'gaze', name: 'Gaze', why: 'rested on the diagram of the towers' },
      ],
    },
    task: {
      kind: 'answer',
      prompt: 'You are the learner. Answer the pop-up.',
      question: 'Did you learn something in the last minute?',
      options: [
        { value: 'yes', label: 'Yes', outcome: 'Yes, I learned something.' },
        { value: 'no', label: 'No', outcome: 'No, I did not learn anything.' },
      ],
      row: { name: 'Self-report', waiting: 'no answer yet' },
      sample: 'yes',
      sampleNote: 'A sample answer is shown.',
    },
    results: [
      {
        text: 'The log shows what the learner did. The answer to the pop-up is the learner’s own word on that minute.',
      },
    ],
    locked: 'Answer the pop-up to label the record.',
    summary: {
      data: 'Clicks, scrolls, searches and gaze, logged by a Chrome extension',
      builds: 'A record of each minute, mapped to the page content',
      checkedBy: 'The learner, in a self-report once a minute',
    },
    source: 'Tracker Toolbox, a Chrome extension. Unpublished prototype.',
    note: 'The records in this scene are made up for illustration, and the pop-up’s question is an example.',
  },
  {
    id: 'dorm',
    label: 'Dorm, laptop',
    heading: 'Browsing history on a dorm laptop',
    badge: 'Synthetic sample',
    alt: 'Line drawing: a student sits at a desk in a dorm room with a laptop and a mug, next to a bed, a window and a shelf. A magnified view shows a browser window with several tabs.',
    steps: [
      { line: 'A dorm room in the evening.', draw: 0 },
      { line: 'A student sits down at the desk.', draw: 1 },
      { line: 'Their browsing history holds traces of what they care about.', draw: 2 },
      {
        line: 'They choose which samples of it to share.',
        flyFrom: 'lens',
        filtered: true,
      },
      {
        line: 'An LLM reads the samples and extracts interests, each with an explanation. Sensitive content is left out.',
        reveal: [0, 1, 2, 3],
      },
      { line: 'The student confirms or rejects each one.' },
    ],
    panel: {
      title: 'The tutor’s learner model',
      empty: 'No interests yet.',
      entries: [
        {
          glyph: 'laptop',
          name: 'bouldering',
          why: 'visited a climbing gym’s pages and route videos',
          sample: 'yes',
        },
        {
          glyph: 'laptop',
          name: 'film photography',
          why: 'searched for film stocks and a lab nearby',
          sample: 'yes',
        },
        { glyph: 'laptop', name: 'home espresso', why: 'read grinder reviews', sample: 'yes' },
        { glyph: 'laptop', name: 'car insurance', why: 'compared quotes', sample: 'no' },
      ],
    },
    task: {
      kind: 'judge',
      prompt: 'You are the student. Confirm or reject each interest.',
      yes: 'Confirm',
      no: 'Reject',
      // The study's share from browsing history, beside the visitor's own (Dec 11, 2026): the
      // visitor's marks are their own judgment, not a test with a right answer.
      tally:
        'You confirmed {n} of {total} ({pct}). Students in the study confirmed about 70% of theirs.',
      sampleNote: 'The sample student’s answers are shown where you gave none.',
    },
    results: [
      {
        big: '70.0%',
        text: 'of the interests extracted from their browsing history were confirmed by the students in the study, on average.',
      },
    ],
    locked: 'Mark all four to see what the students in the study did.',
    summary: {
      data: 'Samples of browsing history that the student chose to share',
      builds: 'A learner model: the student’s interests, each with an explanation',
      checkedBy: 'The student, who confirms or rejects each interest',
    },
    source: LEARNER_SOURCE,
    note: LEARNER_NOTE,
    paper: 'icalt-2026-interest-extraction',
  },
  {
    id: 'dining',
    label: 'Dining hall, phone',
    heading: 'Social-media posts on a phone',
    badge: 'Synthetic sample',
    alt: 'Line drawing: a student eats at a long table in a dining hall and holds a phone. A magnified view of the phone shows two posts, one with a picture and one with a heart.',
    steps: [
      { line: 'Lunch in the dining hall.', draw: 0 },
      { line: 'The same student, eating between classes.', draw: 1 },
      { line: 'Between bites, they scroll and post on social media.', draw: 2 },
      {
        line: 'They choose which posts to share.',
        flyFrom: 'lens',
        filtered: true,
      },
      {
        line: 'An LLM reads the posts and extracts interests, each with an explanation. Sensitive content is left out.',
        reveal: [0, 1, 2, 3],
      },
      { line: 'The student confirms or rejects each one.' },
    ],
    panel: {
      title: 'The tutor’s learner model',
      empty: 'No interests yet.',
      entries: [
        {
          glyph: 'phone',
          name: 'bouldering',
          why: 'posted a video of a finished route',
          sample: 'yes',
        },
        {
          glyph: 'phone',
          name: 'dumplings',
          why: 'posted homemade dumplings with the recipe',
          sample: 'yes',
        },
        { glyph: 'phone', name: 'anime', why: 'reposted one meme', sample: 'no' },
        { glyph: 'phone', name: 'a friend’s band', why: 'shared one gig flyer', sample: 'no' },
      ],
    },
    task: {
      kind: 'judge',
      prompt: 'You are the student. Confirm or reject each interest.',
      yes: 'Confirm',
      no: 'Reject',
      tally:
        'You confirmed {n} of {total} ({pct}). Students in the study confirmed about 56% of theirs.',
      sampleNote: 'The sample student’s answers are shown where you gave none.',
    },
    results: [
      {
        big: '56.0%',
        text: 'of the interests extracted from their posts were confirmed, on average, a smaller share than from browsing history.',
      },
      {
        big: '2.14',
        text: 'grounded units of information per confirmed interest in the posts’ explanations, compared with 1.58 for browsing history.',
      },
    ],
    locked: 'Mark all four to see what the students in the study did.',
    summary: {
      data: 'Samples of social-media posts that the student chose to share',
      builds: 'The same learner model, with more grounded information per confirmed interest',
      checkedBy: 'The student, who confirms or rejects each interest',
    },
    source: LEARNER_SOURCE,
    note: LEARNER_NOTE,
    paper: 'icalt-2026-interest-extraction',
  },
  {
    id: 'puppet',
    label: 'Classroom, puppet',
    heading: 'A puppet tracked by a camera and a motion sensor',
    alt: 'Line drawing: a storyteller at a classroom table holds up a small puppet in front of a camera, next to a laptop. A magnified view of the laptop screen shows a cartoon character facing the same way as the puppet.',
    steps: [
      { line: 'A classroom table with a camera and a laptop.', draw: 0 },
      { line: 'A storyteller moves a 3D-printed puppet in front of the camera.', draw: 1 },
      {
        line: 'The camera tracks where the puppet is. A motion sensor on it tracks how it turns.',
        draw: 2,
      },
      {
        line: 'A YOLO detector finds the puppet’s position in the camera image.',
        flyFrom: 'camera',
        reveal: [0],
      },
      {
        line: 'An IMU on the puppet reports its rotation over Bluetooth.',
        flyFrom: 'chip',
        reveal: [1],
      },
      { line: 'On screen, the digital puppet moves with the real one.' },
    ],
    panel: {
      title: 'The digital puppet',
      empty: 'No tracking yet.',
      entries: [
        { glyph: 'camera', name: 'Where it is', why: 'position, from a YOLO detector' },
        {
          glyph: 'chip',
          name: 'How it turns',
          why: 'rotation, from an IMU on the puppet, over Bluetooth',
        },
      ],
    },
    task: {
      kind: 'turn',
      prompt: 'Turn the puppet and watch the character on the screen.',
      button: 'Turn the puppet',
      facing: [
        'The puppet faces right. The character on screen faces right.',
        'The puppet faces left. The character on screen faces left too.',
      ],
    },
    results: [
      {
        text: 'The turn reaches the screen through the IMU, and the position through the camera. Unity animates the character in real time.',
      },
    ],
    locked: 'Turn the puppet once to see how the turn travels.',
    summary: {
      data: 'A camera image, and a motion sensor (IMU) on a 3D-printed puppet',
      builds: 'A digital puppet, animated in Unity in real time',
      checkedBy: 'A perception study with 23 MTurk workers',
    },
    source:
      'Puppet storytelling system, built for the NSF project To Enact, To Tell, To Write (HCII 2021).',
    note: 'The drawing is an illustration, not a picture of the system.',
    paper: 'hcii-2021-puppet-system',
  },
  {
    // Hands as Narrators (ICIDS 2026; D89). Its steps follow the arc of Jimmy's whiteboard video of
    // the paper, in its words where they fit; every number is the paper's (facts.md §5.4).
    id: 'reuptake',
    label: 'Story, webcam',
    heading: 'A story told with the hands, and the return trip to its recording',
    alt: 'Line drawing: on the left, two hands act out a story over a table in front of a webcam, one spread like a tree and one shaped like a rabbit, under a cloud that holds the story, two trees and a rabbit. A calendar marks a day and the same day a week later. On the right, a screen shows a writing pane beside a video of the same hands, with a ring where the writer looks and a timeline with a cursor; a mark on the screen shows the reason picked for going back to the video.',
    steps: [
      { line: 'Part one: a table in front of a webcam.', draw: 0 },
      {
        line: 'A student makes up a short story and acts it out with their hands while narrating. This is hand enactment.',
        draw: 1,
      },
      {
        line: 'They are told they will write the story a week later and can go back to the recording, so they need not memorize it.',
        draw: 2,
      },
      {
        line: 'Part two, about a week later: their own video on one side of the screen, a pane for writing on the other.',
        draw: 3,
      },
      {
        line: 'The platform logs every play, pause, drag and keystroke, and follows their gaze through the webcam.',
        flyFrom: 'screen',
        reveal: [0, 1, 2, 3],
      },
      {
        line: 'Each look back at the video, tied to a logged action, is one return trip: an episode of idea reuptake.',
      },
      { line: 'Why does the writer go back?' },
    ],
    panel: {
      title: 'What the platform logs',
      empty: 'Nothing logged yet.',
      entries: [
        {
          glyph: 'play',
          name: 'Play and pause',
          why: 'each play and pause of the student’s own video',
        },
        {
          glyph: 'drag',
          name: 'Drag',
          why: 'the cursor dragged along the timeline to reach a moment',
        },
        { glyph: 'keys', name: 'Keystrokes', why: 'every key typed in the writing pane' },
        {
          glyph: 'gaze',
          name: 'Gaze',
          why: 'where on the screen they look, from the webcam, with WebGazer.js',
        },
      ],
    },
    task: {
      kind: 'choose',
      prompt:
        'Guess first: pick a reason and check your guess. Then pick any reason to see how often the study inferred it.',
      question: 'Which reason do you think was most common?',
      options: [
        {
          value: 'forgot',
          label: 'Forgot details',
          outcome:
            'Forgot details: 249 of 397 episodes (62.7%), by far the most common. Writers even re-forgot ideas they had recovered in the same session, once wording, spelling and grammar took their attention.',
        },
        {
          value: 'organize',
          label: 'Organize connections',
          outcome:
            'Organize connections: 55 of 397 episodes. The writer paused, found related elements in the video, and went on writing, at times in another place.',
        },
        {
          value: 'confirm',
          label: 'Confirm completion',
          outcome:
            'Confirm completion: 49 of 397 episodes, 36 of them a second or less: after a paragraph, a quick look to verify what was already known, then on.',
        },
        {
          value: 'quality',
          label: 'Improve quality',
          outcome:
            'Improve quality: 37 of 397 episodes, 24 of them a second or less: the writer stopped, checked the video and reworked the wording.',
        },
        {
          value: 'distraction',
          label: 'Distraction',
          outcome:
            'Distraction: 7 of 397 episodes, all longer than a second: after a stretch of neither watching nor writing, the writer went back to the video to pick up the story.',
        },
      ],
      sample: 'forgot',
      sampleNote: 'A sample is shown.',
      // The answer is the study's most common reason (facts.md §5.4); the counts are its own.
      guess: {
        answer: 'forgot',
        said: {
          forgot:
            'Your guess matches the study: Forgot details was by far the most common reason, 249 of 397 episodes.',
          organize: missedReason('Organize connections'),
          confirm: missedReason('Confirm completion'),
          quality: missedReason('Improve quality'),
          distraction: missedReason('Distraction'),
        },
        shown: 'The study’s answer: Forgot details, 249 of 397 episodes.',
        // Each reason's line gives its count, so it waits for the guess.
        outcomesAfter: true,
        counts: {
          caption: 'Reasons the study inferred, of 397 episodes',
          of: 397,
          values: { forgot: 249, organize: 55, confirm: 49, quality: 37, distraction: 7 },
        },
      },
    },
    results: [
      {
        big: 'Roughly a quarter',
        text: 'of total writing time went to the return trip: on average 11.9 returns per writer that lasted more than a second, about 17.7 seconds each.',
      },
      {
        big: '13 of 24',
        text: 'writers watched the video through once, began writing, and went back as the need arose. Of the rest, 7 wrote while it played, 2 watched it all before writing, and 2 paused only at particular moments.',
      },
      {
        big: '3.4 drags',
        text: 'on average to reach one moment of the linear video: navigation was not a quick preamble to the return trip but a substantial part of it.',
      },
    ],
    locked: 'Make your guess to see what the study found.',
    summary: {
      data: 'The student’s own recording of their hands, and a log of video actions, keystrokes and webcam gaze while they write',
      builds:
        'The researchers’ coding of the screen recordings: each return to the recording, with a reason inferred from behavior',
      checkedBy:
        'A second coder (Cohen’s κ = .87), with each return anchored to a logged event to offset webcam gaze noise',
    },
    source:
      'Hands as Narrators: a two-part online study with 24 university students, funded by the NSF project To Enact, To Tell, To Write (ICIDS 2026).',
    note: 'The drawing is an illustration, not a picture of the study: the hands and their story are made up for it. The researchers inferred the reasons from what writers did, not from what they said, and the study did not measure story quality.',
    paper: 'icids-2026-hands-as-narrators',
    // The web platform the study ran on, with its own page (facts.md §7).
    platform: 'gaze-log-platform',
  },
  {
    id: 'city',
    label: 'Street, flood',
    heading: 'A flooded street, seen through three channels',
    badge: 'Simulated',
    alt: 'Line drawing: a street with two houses under rain and flood water. A resident with an umbrella holds a phone next to a sensor post. A magnified view shows a map grid with one cell marked, and lines run to it from the sensor, the phone and a card that stands for a social post.',
    steps: [
      { line: 'A street during a hurricane flood.', draw: 0 },
      { line: 'A resident steps outside with a phone.', draw: 1 },
      {
        line: 'Sensors, citizen reports and social posts all point at cells of one map.',
        draw: 2,
      },
      {
        line: 'A sensor shows an anomaly in this cell.',
        flyFrom: 'sensor',
        reveal: [0],
      },
      {
        line: 'A social post reports flooding in the same cell. An LLM parses it into a hazard event.',
        flyFrom: 'post',
        reveal: [1],
      },
      {
        line: 'Two channels line up, so nearby residents get a one-tap verification quest. A citizen report from the same cell makes three.',
        flyFrom: 'phone',
        reveal: [2],
      },
      { line: 'When all three channels line up in one cell, the event is confirmed.' },
    ],
    panel: {
      title: 'One cell of the city’s digital twin',
      empty: 'No channel has reported yet.',
      entries: [
        { glyph: 'sensor', name: 'Sensor', why: 'an anomaly in this cell' },
        {
          glyph: 'post',
          name: 'Social post',
          why: 'a post from this cell, parsed into a hazard event',
        },
        {
          glyph: 'phone',
          name: 'Citizen report',
          why: 'a resident’s report, parsed into a hazard event',
        },
      ],
    },
    task: {
      kind: 'toggle',
      prompt: 'Switch a channel off and see what the cell loses.',
      channels: [
        { part: 'sensor', label: 'Sensor' },
        { part: 'social', label: 'Social post' },
        { part: 'citizen', label: 'Citizen report' },
      ],
      verdicts: [
        {
          label: 'Confirmed',
          text: 'All three channels line up in this cell, so the event is confirmed.',
        },
        {
          label: 'Verification quest',
          text: 'Two channels line up. Nearby residents get a one-tap verification quest, and the event is not confirmed yet.',
        },
        {
          label: 'Not confirmed',
          text: 'One channel alone meets neither rule, so the cell stays unconfirmed.',
        },
        { label: 'No data', text: 'No channel reports from this cell.' },
      ],
      off: 'switched off',
    },
    // The replay's numbers with the conditions the DTRUE 2026 abstract gives them (facts.md §5.3,
    // D86): the first confirmation and the four cells come with simulated phone barometers, and
    // the abstract's last sentence on the replay says what the confirmations mean. The channels
    // "line up" (Jimmy's word for the rule, Dec 17, 2026): the rule confirms whatever their
    // content, and the replay's first confirmed cell is not a flood (facts.md §5.3). The last
    // result quotes the abstract, so it keeps the abstract's "coincided".
    results: [
      {
        big: '10.8 hours',
        text: 'into a 30-hour simulated replay modeled on Hurricane Irma, three channels first lined up in one cell (with simulated phone barometers).',
      },
      {
        text: 'By hour 19, simulated phone barometers in 14 neighborhoods gave four confirmed cells and three open quests; official stations alone, as in a zero-install deployment, gave one.',
      },
      {
        text: 'With a citywide simulated pressure drop, confirmations mark where reports and posts coincided: mechanism behavior, not detection performance.',
      },
    ],
    locked: 'Switch a channel off or on to see the replay’s numbers.',
    // TODO(jimmy): the talk slides mark "Confirmed events update the twin" planned (facts.md §5.3).
    // May "It builds" and the panel's title "One cell of the city’s digital twin" stay?
    summary: {
      data: 'Sensors, citizen reports and social posts',
      builds: 'A cell of the city’s digital twin, confirmed when three channels line up',
      checkedBy: 'Nearby residents, through a one-tap verification quest',
    },
    source:
      'CS-UDT flood prototype for Jacksonville (DTRUE 2026, with Jatin Verma and Ava Prator).',
    // The LLM step as Jimmy confirmed it on Nov 29, 2026 (facts.md §5.3, D87): the live demo parsed
    // with Claude on a server; the copy on this site uses keyword rules only.
    note: 'Everything in this scene is simulated: the replay is modeled on a past hurricane, and the reports and posts are synthetic. For the live demo at DTRUE 2026, co-author Jatin Verma built and ran a server that sent each report and post to an LLM (Claude) to parse into a hazard event, with keyword rules as a fallback. The copy on this site has no server and uses keyword rules only.',
    paper: 'dtrue-2026-csudt-framework',
  },
  {
    // LociVision (D94): the home memory Jimmy built with Claude Code (facts.md §7), on a made-up
    // garage shelf. Two steps, from Jimmy's message of Dec 1, 2026: review what Claude proposes
    // from a new photo (nothing is saved until the owner confirms it), then find something the
    // record has; the panel lists the proposals first, so the review comes first.
    id: 'home',
    label: 'Garage, shelf',
    heading: 'Somewhere on this shelf: a memory of where things are',
    badge: 'Made-up home',
    alt: 'Line drawing: a garage shelf with three tiers. On top, a blue bin and a label maker; on the middle tier, an orange cardboard box and a drill case; on the bottom tier, three paint cans, a coiled cord and a crumpled rag. At the top left, a small floor plan with a pin on the shelf, and the pin’s photos in a stack. At the top right, a thought cloud holds a drill battery and a question mark. At the right, a phone shows a new photo of the bottom tier under a four-by-four grid, with a box around each thing proposed. A mark shows where the thing picked is.',
    steps: [
      { line: 'A garage shelf, with things in front of other things.', draw: 0 },
      {
        line: 'On the home’s floor plan, a pin marks the shelf. The pin keeps the shelf’s photos, dated, the newest on top.',
        draw: 1,
      },
      {
        line: 'The owner puts things away on the bottom tier and takes a photo. Claude reads it through a 4\u00A0×\u00A04 grid and proposes what is there, each in a dashed box.',
        draw: 2,
        flyFrom: 'photo',
        reveal: [0, 1, 2],
      },
      { line: 'Nothing is saved until the owner confirms it.' },
      {
        line: 'Weeks later, the owner knows the drill battery is on this shelf somewhere, and cannot see it.',
        draw: 3,
      },
      { line: 'Which proposals are right, and where is the battery?' },
    ],
    panel: {
      title: 'What Claude proposes',
      empty: 'Nothing proposed yet.',
      entries: [
        {
          glyph: 'cans',
          name: 'Paint cans',
          why: 'three, on the bottom tier, cells A2 to B4',
          sample: 'yes',
        },
        {
          glyph: 'glove',
          name: 'Work gloves',
          why: 'a pair, on the bottom tier, cells C3 to D4',
          sample: 'no',
        },
        {
          glyph: 'cord',
          name: 'Extension cord',
          why: 'coiled, on the bottom tier, cells B3 to C4',
          sample: 'yes',
        },
      ],
    },
    task: {
      kind: 'find',
      prompt:
        'Confirm or discard each thing Claude proposes from the new photo. Then pick something to find.',
      find: {
        question: 'Looking for',
        options: [
          {
            value: 'battery',
            label: 'Drill battery',
            outcome:
              'Drill battery: on the middle tier, behind the orange box. An older photo of the shelf shows it there, and a newer one shows the box in front of it, so the record keeps it as buried, not gone.',
          },
          {
            value: 'bulbs',
            label: 'Spare light bulbs',
            outcome:
              'Spare light bulbs: in the blue bin on the top tier, where the shelf’s newest photo shows them.',
          },
          {
            value: 'pump',
            label: 'Bike pump',
            outcome:
              'Bike pump: missing. The record has it on the floor under the bottom tier, and a later search there did not find it; the record keeps that search too.',
          },
        ],
        sample: 'battery',
        sampleNote: 'Samples are shown where you gave no answer.',
      },
      review: {
        yes: 'Confirm',
        no: 'Discard',
        tally: 'You saved {n} of {total} proposals.',
        // The pick's note covers both steps; this one is not shown.
        sampleNote: 'Samples are shown where you gave no answer.',
        // The scene's own first result: the "work gloves" are an old rag (Dec 11, 2026).
        wrong: {
          entry: 1,
          saved:
            'You saved the “work gloves”, but in this photo they are an old rag: the record now holds gloves that are not on the shelf.',
          discarded:
            'You discarded the “work gloves”: in this photo they are an old rag, so they stay out of the record.',
        },
      },
    },
    results: [
      {
        big: 'Saved only on confirm',
        text: 'Each proposal stays a dashed draft until the owner confirms it. In this photo the “work gloves” are an old rag: discarding them keeps them out of the record.',
      },
      {
        big: 'No study yet',
        text: 'LociVision is built; no user study has started, so this scene shows how it works, not how well.',
      },
      {
        big: '10 photos an hour',
        text: 'per IP address in the public demo, where Claude reads the photos you send. Its household is made up; it opens with sample photos, four of them real, and readings Claude made in advance.',
      },
    ],
    locked: 'Pick something to find and review the proposals to see more.',
    summary: {
      data: 'Phone photos of a spot, at a pin on the home’s floor plan, taken when something is put away',
      builds:
        'Claude’s proposals for each photo: the things in it, the grid cells each sits in, and what is in front of or on top of what',
      checkedBy: 'The owner: a proposal is saved only once they confirm it',
    },
    source:
      'LociVision, a home memory for where things are, built with Claude Code. The system is built; no user study has started.',
    note: 'The home, its shelf and its things are made up, and the drawing is an illustration.',
    build: 'locivision',
  },
  {
    id: 'views',
    label: 'Classroom, tablet',
    heading: 'A student’s experiences, shown to the teacher three ways',
    badge: 'Synthetic sample',
    alt: 'Line drawing: a teacher stands in a classroom and holds a tablet, while a student at a desk raises a hand. A magnified view of the tablet shows what the student has experienced: as lines of text, as a mind map or as a small picture, depending on the view picked.',
    steps: [
      { line: 'A classroom in the middle of a lesson.', draw: 0 },
      { line: 'A student raises a hand, and the teacher turns to them.', draw: 1 },
      {
        line: 'On a tablet, the teacher looks at what this student has experienced, to link the lesson to it.',
        draw: 2,
      },
      {
        line: 'The same information can be shown as plain text, as a mind map or as a story illustration.',
        flyFrom: 'tablet',
        reveal: [0, 1, 2],
      },
      { line: 'Which view does the teacher take in fastest, and with the least effort?' },
    ],
    panel: {
      title: 'What this student has experienced',
      empty: 'Nothing shown yet.',
      entries: [
        { glyph: 'fish', name: 'fishing trips', why: 'goes fishing with a grandparent' },
        { glyph: 'sprout', name: 'a vegetable garden', why: 'grows tomatoes at home' },
        { glyph: 'wave', name: 'a trip to the coast', why: 'saw tide pools last summer' },
      ],
    },
    task: {
      kind: 'choose',
      prompt: 'You are the teacher. Pick a view to see it, then check your guess.',
      question: 'Which view do you expect to take in with the least time and effort?',
      options: [
        {
          value: 'text',
          label: 'Plain text',
          outcome: 'Plain text: one sentence per experience, to read in turn.',
        },
        {
          value: 'map',
          label: 'Mind map',
          outcome: 'Mind map: the student in the middle, and one branch per experience.',
        },
        {
          value: 'story',
          label: 'Story illustration',
          outcome: 'Story illustration: the three experiences drawn as one small scene.',
        },
      ],
      sample: 'text',
      sampleNote: 'A sample view is shown.',
      // The study's result (facts.md §5.5), in the words of the scene's own result below.
      guess: {
        answer: 'story',
        said: {
          text: 'Not what the study found: the story illustration, and to a lesser extent the mind map, lowered the mental effort and the time needed.',
          map: 'Close: in the study the mind map lowered the mental effort and the time needed, to a lesser extent than the story illustration.',
          story:
            'Your guess matches the study: the story illustration lowered the mental effort and the time needed, and the mind map did so to a lesser extent.',
        },
        shown: 'The study’s answer: the story illustration, and to a lesser extent the mind map.',
        // A view's line only describes it, so the visitor may look at each before guessing.
        outcomesAfter: false,
      },
    },
    results: [
      {
        text: 'In the study, the story illustration, and to a lesser extent the mind map, lowered the mental effort and the time needed to take in the information.',
      },
    ],
    locked: 'Make your guess to see what the study found.',
    summary: {
      data: 'A student’s personally relevant information, such as their experiences',
      builds: 'A view of it for the teacher: plain text, a mind map or a story illustration',
      checkedBy: 'A within-subjects study of response accuracy, response time and mental effort',
    },
    source: 'Three visualizations compared in a hypothetical teaching scenario (IEEE ICALT 2021).',
    note: 'The classroom, the tablet, the student and the experiences in this scene are made up for illustration.',
    paper: 'icalt-2021-visual-efficiency',
  },
  {
    id: 'pris',
    label: 'Classroom, Kinect pilot',
    heading: 'A teacher’s words, heard by a Kinect and matched to students',
    badge: 'Synthetic sample',
    alt: 'Line drawing: a teacher walks between tables of students in a classroom and talks. A Kinect sensor under the board picks up what the teacher says and follows where the teacher stands, marked by a ring on the floor. A speech bubble shows a picture of what the teacher talks about, and the students it matches are highlighted at their table.',
    steps: [
      { line: 'First, PRIS in person: a classroom with tables of students.', draw: 0 },
      { line: 'A teacher walks between the tables and talks.', draw: 1 },
      {
        line: 'A Kinect sensor picks up what the teacher says and where the teacher stands.',
        draw: 2,
      },
      {
        line: 'Speech recognition turns the teacher’s words into text, in real time.',
        flyFrom: 'kinect',
        reveal: [0, 1],
      },
      {
        line: 'PRIS looks up students’ personal information that relates to those words.',
        reveal: [2],
      },
      { line: 'The teacher can bring what it finds into the lesson.' },
    ],
    panel: {
      title: 'What PRIS works with',
      empty: 'Nothing picked up yet.',
      entries: [
        { glyph: 'mic', name: 'Speech', why: 'the teacher’s words, recognized as text' },
        {
          glyph: 'pin',
          name: 'Position',
          why: 'where the teacher stands in the classroom, from the Kinect',
        },
        {
          glyph: 'card',
          name: 'Students',
          why: 'their personal information that relates to the words',
        },
      ],
    },
    task: {
      kind: 'choose',
      prompt: 'You are the teacher. Pick what you say next.',
      question: 'Say',
      options: [
        {
          value: 'volcano',
          label: '“Today: volcanoes.”',
          outcome:
            'PRIS finds two students: one hiked up a volcano on a family trip, one built a model volcano.',
        },
        {
          value: 'pizza',
          label: '“Let’s cut a pizza into eighths.”',
          outcome: 'PRIS finds a student who helps at a family pizza shop on weekends.',
        },
        {
          value: 'bees',
          label: '“Who has seen a beehive?”',
          outcome: 'PRIS finds a student whose family keeps bees.',
        },
      ],
      sample: 'volcano',
      sampleNote: 'A sample is shown.',
    },
    results: [
      {
        text: 'This in-person version was built and pilot-tested. Then COVID came, and the experiment did not go on. The study the paper reports ran later, in simulated online classes on Zoom: the next scene.',
      },
    ],
    locked: 'Pick what the teacher says to see how this version was tested.',
    summary: {
      data: 'The teacher’s speech and position in the classroom, from a Kinect',
      builds: 'In real time, students’ personal information that relates to what the teacher says',
      checkedBy: 'A pilot test, before COVID stopped the experiment',
    },
    source:
      'The in-person version of PRIS, a real-time system for personalized teaching support. The paper (HCI International 2022) reports the later study on Zoom, not this pilot.',
    note: 'The classroom, what the teacher says, the students and their information in this scene are made up for illustration.',
  },
  {
    id: 'zoom',
    label: 'Zoom class, laptop',
    heading: 'A teacher’s words on Zoom, heard by the laptop and matched to students',
    badge: 'Synthetic sample',
    alt: 'Line drawing: a teacher sits at a laptop on a desk and talks. On the laptop’s screen, a class on Zoom shows four students, each in a video tile, next to a card of their information. Sound waves run from the teacher toward the laptop’s microphone. A speech bubble shows a picture of what the teacher talks about, and the students it matches are marked in their tiles.',
    steps: [
      {
        line: 'Later, after an in-person pilot, PRIS on Zoom: a simulated online class, with researchers as the students.',
        draw: 0,
      },
      { line: 'A teacher teaches from a laptop and talks.', draw: 1 },
      { line: 'The laptop’s microphone picks up the teacher’s voice.', draw: 2 },
      {
        line: 'Speech recognition turns the teacher’s words into text, in real time.',
        flyFrom: 'mic',
        reveal: [0],
      },
      {
        line: 'Keyword matching finds students’ personal information that relates to those words, and PRIS shows it to the teacher.',
        reveal: [1, 2],
      },
      { line: 'The teacher can bring what it shows into the lesson.' },
    ],
    panel: {
      title: 'What PRIS works with',
      empty: 'Nothing picked up yet.',
      entries: [
        {
          glyph: 'mic',
          name: 'Speech',
          why: 'the teacher’s words, from the laptop’s microphone, recognized as text',
        },
        {
          glyph: 'search',
          name: 'Keywords',
          why: 'words that match students’ personal information',
        },
        {
          glyph: 'card',
          name: 'Students',
          why: 'their personal information that relates to the words, shown to the teacher',
        },
      ],
    },
    task: {
      kind: 'choose',
      prompt: 'You are the teacher. Pick what you say next.',
      question: 'Say',
      options: [
        {
          value: 'volcano',
          label: '“Today: volcanoes.”',
          outcome:
            'PRIS shows two students: one hiked up a volcano on a family trip, one built a model volcano.',
        },
        {
          value: 'pizza',
          label: '“Let’s cut a pizza into eighths.”',
          outcome: 'PRIS shows a student who helps at a family pizza shop on weekends.',
        },
        {
          value: 'bees',
          label: '“Who has seen a beehive?”',
          outcome: 'PRIS shows a student whose family keeps bees.',
        },
      ],
      sample: 'volcano',
      sampleNote: 'A sample is shown.',
    },
    results: [
      {
        big: '8',
        text: 'participants each taught as the teacher in simulated online classes on Zoom, and four researchers played the students.',
      },
      {
        text: 'PRIS was compared with notecards. With PRIS, usability was better, the teacher’s cognitive load was lower, and personalized teaching happened more often.',
      },
    ],
    locked: 'Pick what the teacher says to see what the study found.',
    summary: {
      data: 'The teacher’s speech, from the laptop’s microphone',
      builds: 'In real time, students’ personal information that relates to what the teacher says',
      checkedBy: 'A within-subjects study with 8 participants that compared PRIS with notecards',
    },
    source:
      'PRIS in simulated online classes on Zoom: the study the paper reports (HCI International 2022).',
    note: 'The class, what the teacher says, the students and their information in this scene are made up for illustration.',
    paper: 'hcii-2022-information-retrieval',
  },
  {
    id: 'context',
    label: 'Staff room, focus group',
    heading: 'What teachers draw on to make a lesson relevant',
    badge: 'Synthetic sample',
    alt: 'Line drawing: teachers sit around a table in a staff room and talk, with a lesson plan in the middle. Three speech bubbles above them hold a clock, a running figure and a map pin; the bubbles of the kinds the examples are sorted into are highlighted.',
    steps: [
      { line: 'A staff room after school.', draw: 0 },
      { line: 'Teachers meet in a focus group, with a lesson plan on the table.', draw: 1 },
      { line: 'They describe how they link a lesson to their students’ lives.', draw: 2 },
      {
        line: 'Three kinds of context stand out: time, activity and location.',
        flyFrom: 'bubbles',
        reveal: [0, 1, 2],
      },
      { line: 'Each ties the lesson to what students have experienced.' },
    ],
    // The scene's three made-up examples, each written for one of the paper's three kinds of
    // context (Dec 11, 2026): the visitor sorts them. The rows name no kind, and share one glyph,
    // so nothing gives the answer away before the visitor sorts.
    panel: {
      title: 'Three made-up examples',
      empty: 'Nothing named yet.',
      entries: [
        {
          glyph: 'card',
          name: 'The week of the first frost',
          why: 'a lesson on ice and water, when students have just seen ice on the windows',
          sample: 'time',
        },
        {
          glyph: 'card',
          name: 'A weekend soccer game',
          why: 'a lesson on speed and distance, linked to the game many students played',
          sample: 'activity',
        },
        {
          glyph: 'card',
          name: 'The river on the way to school',
          why: 'a lesson on erosion, linked to the river students cross',
          sample: 'location',
        },
      ],
    },
    task: {
      kind: 'sort',
      prompt: 'Sort each example into the kind of context it draws on.',
      kinds: [
        { value: 'time', label: 'Time' },
        { value: 'activity', label: 'Activity' },
        { value: 'location', label: 'Location' },
      ],
      tally: 'You sorted {n} of {total} into the kind it was written for.',
      written: 'Written for:',
      sampleNote: 'Samples are shown where you gave no answer.',
    },
    results: [
      {
        text: 'From the focus groups, the paper identifies three categories of context, time, activity and location, each tied to the lesson and to students’ prior experiences.',
      },
      {
        text: 'The paper turns them into design implications for adaptive teacher support systems.',
      },
    ],
    locked: 'Sort the three examples to see what the focus groups found.',
    summary: {
      data: 'Focus groups with teachers',
      builds:
        'Three categories of context, and design implications for adaptive teacher support systems',
      checkedBy:
        'This site has no record of a separate check of the categories; they come from what the teachers described',
    },
    source: 'Focus groups with teachers on making instruction relevant (IEEE ICALT 2023).',
    note: 'The staff room, the teachers and the examples in this scene are made up for illustration.',
    paper: 'icalt-2023-context-for-contextualizing',
  },
];
