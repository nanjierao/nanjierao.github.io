// The section "How AI learns about people and places" (D66, D68; on /scenes/ since D109) and its sketch
// scenes, the teacher scenes among them since D76: every sentence and number they show comes from two
// data modules, the sketch scenes' and the text below them, so the checks here cover both (part
// headings and fixed labels are in the components; the end-to-end tests read the rendered
// pages). Numbers must be in content/facts.md and stay with the study facts.md gives them to,
// the term is "learner model", and the copy has no em dashes.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import * as page from '../../src/data/learners-teachers.ts';
import * as sketch from '../../src/data/sketch-scenes.ts';
import { CANVAS, DRAWINGS } from '../../src/data/sketch-drawings.ts';
import { GLYPHS } from '../../src/data/sketch-glyphs.ts';
import { TIMING } from '../../src/scripts/sketch-timing.ts';
import { CV_LINK, NAV } from '../../src/data/site.ts';
import { HONORS, TIMELINE } from '../../src/data/cv.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const FACTS = readFileSync(join(ROOT, 'content', 'facts.md'), 'utf8').replace(/\*\*/g, '');
/** facts.md on one line, without emphasis marks, for matching sentences and titles. */
const FACTS_LINE = FACTS.replace(/[*_]/g, '').replace(/\s+/g, ' ');
/** The page uses typographic apostrophes; facts.md uses straight ones. */
const plain = (text: string) => text.replace(/’/g, "'");

/** Every string in the module, however deeply nested. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

/** Sentences and labels, without paths and one-word keys. */
const copyOf = (module: unknown) =>
  // Keys such as "tracker" or "cell-hatch" are not copy; a value made of digits ("77") is.
  strings(module).filter((text) => !text.startsWith('/') && !/^[a-z-]+$/.test(text));
const COPY = [...copyOf(page), ...copyOf(sketch)];
const LINKS = strings(page).filter((text) => text.startsWith('/'));

/** The numbers a sentence shows, as written (single digits are counts of things on screen). */
const numbersIn = (text: string) =>
  (text.match(/(?<![\w.])(?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?|\.\d+)/g) ?? []).filter(
    (n) => !/^\d$/.test(n),
  );
const inText = (number: string, text: string) =>
  new RegExp(`(?<![\\d.,])${number.replace(/[.]/g, '\\.')}(?![\\d])`).test(text);

describe('copy of the home page section and its sketch scenes', () => {
  it('shows only numbers that are in facts.md', () => {
    for (const text of COPY) {
      for (const number of numbersIn(text)) {
        expect(inText(number, FACTS), `"${number}" in "${text}" is not in facts.md`).toBe(true);
      }
    }
  });

  it('says "learner model" and never "world model"', () => {
    const all = COPY.join(' ');
    expect(all).toContain('learner model');
    expect(all).not.toMatch(/world model/i);
  });

  it('has no em dashes, markers or words CLAUDE.md rules out', () => {
    for (const text of COPY) {
      expect(text).not.toContain('—');
      expect(text).not.toMatch(/TODO|VERIFY|DRAFT/);
      expect(text).not.toMatch(/\b(passionate|cutting-edge|leverage|innovative)\b/i);
    }
  });

  it('keeps the §5.2 caveat next to the inferred share', () => {
    const note = page.GROUNDING_NOTE.join(' ');
    expect(note).toContain('44.7%');
    expect(note).toContain('Inferred does not mean false');
    expect(note).toContain('does not test truth');
  });

  it('quotes the dissertation takeaway word for word', () => {
    const quote = /“([^”]+)”/.exec(page.LEARNER_STUDIES[0]!.found)![1]!;
    expect(FACTS_LINE).toContain(plain(quote));
  });

  it('gives every work its own title, exactly as facts.md has it', () => {
    for (const study of page.LEARNER_STUDIES) {
      expect(FACTS_LINE, study.id).toContain(plain(study.title));
      expect(study.label, study.id).not.toBe(study.title);
    }
  });

  it('calls no paper "accepted" or "to appear" unless its facts.md §6 entry does (D78)', () => {
    // The ICIDS 2026 card still said "accepted (to appear)" after the publication list had the
    // volume and the pages.
    const section = FACTS.slice(FACTS.indexOf('\n## 6. '), FACTS.indexOf('\n## 7. '));
    const entries = section
      .split(/\n(?=\d+\. )/)
      .map((entry) => entry.split('\n\n')[0]!.replace(/[*_]/g, '').replace(/\s+/g, ' '));
    const waiting = /accepted|to appear/i;
    let checked = 0;
    for (const study of page.LEARNER_STUDIES) {
      const entry = entries.find((text) => text.includes(plain(study.title)));
      if (!entry) continue;
      checked++;
      if (!waiting.test(entry)) expect(study.where, study.id).not.toMatch(waiting);
    }
    expect(checked).toBeGreaterThanOrEqual(3);
    expect(page.LEARNER_STUDIES.find((study) => study.id === 'icids-2026')!.where).toBe(
      'ICIDS 2026, full paper',
    );
  });

  it('keeps each number with the study and the meaning facts.md gives it', () => {
    const [dissertation, icalt, icids, ieeevr] = page.LEARNER_STUDIES;
    const coding = page.STEPS[2]!.items[2]!.detail;
    const pinned: Array<[inFacts: RegExp, copy: string, inCopy: RegExp]> = [
      [/transcripts of 35 college students/, dissertation!.who, /35 in the asking study/],
      [/32 retained after data-quality screening/, dissertation!.who, /32 in the records study/],
      [
        /Browsing history had higher precision: 70\.0% \(SD = 18\.7\) confirmed vs\. 56\.0% \(SD = 18\.4\) for posts, the mean per student/,
        icalt!.found,
        /70\.0% of the interests found in browsing history and 56\.0% of those found in posts, on average/,
      ],
      [
        /Posts' explanations carried more grounded information per confirmed interest \(2\.14 vs\. 1\.58/,
        icalt!.found,
        /Posts’ explanations carried more grounded information .*\(2\.14 units compared with 1\.58\)/,
      ],
      // The ICIDS 2026 card's sentences, whole: their number words escape the number check.
      [
        /Hands as Narrators \(ICIDS 2026.{0,200}?two-part study, N = 24/,
        icids!.who,
        /^24 participants in a two-part study\.$/,
      ],
      [
        /returning to recorded hand enactments took about a quarter of writing time; four strategies, five behaviorally inferred reasons/,
        icids!.found,
        /^Returning to recorded hand enactments took about a quarter of writing time\. The paper describes four strategies and five behaviorally inferred reasons\.$/,
      ],
      [
        /IEEE VR 2020\): Latin-square within-subjects study, N = 25/,
        ieeevr!.who,
        /^25 participants/,
      ],
      [
        /1,130 units . 625 grounded and 505 \(44\.7%\) inferred/,
        page.GROUNDING_NOTE[0]!,
        /Nearly half of the units in its explanations \(44\.7%\) were inferred/,
      ],
      [
        /Study 1 \(asking\).*Coding: two coders double-coded 25 of the transcripts/,
        coding,
        /^in the asking study, two coders double-coded 25 of the transcripts$/,
      ],
      [
        /The dissertation's Study 2 extractor: the 384 explanations/,
        page.GROUNDING_NOTE[0]!,
        /^In the dissertation’s records study I also checked/,
      ],
      [
        /Teaser \(Jimmy, Dec 15, 2026\): .{0,200}the full tutoring-dialogue paper is in preparation/,
        dissertation!.found,
        /The asking study’s results come with the tutoring-dialogue paper, in preparation\.$/,
      ],
      [
        /Survey of 81 studies on teacher autonomy vs\. automation/,
        page.TEACHER_ITEMS[3]!.text,
        /^A survey of 81 studies on teacher autonomy and automation/,
      ],
      [
        /32 retained after data-quality screening/,
        page.SOURCES_FIGURE.note,
        /^32 participants after/,
      ],
    ];
    for (const [inFacts, copy, inCopy] of pinned) {
      expect(FACTS_LINE, String(inFacts)).toMatch(inFacts);
      expect(copy).toMatch(inCopy);
    }
  });

  it('credits the dataset the asking study used, and scopes the diagram to the dissertation', () => {
    expect(page.LEARNER_STUDIES[0]!.observed).toContain('existing transcripts');
    expect(page.LEARNER_STUDIES[0]!.observed).toContain('Dr. Abhishek Kulkarni’s dataset');
    expect(FACTS_LINE).toContain("Dr. Abhishek Kulkarni's dataset");
    const diagram = page.STEPS.flatMap((step) => step.items.map((item) => item.detail)).join(' ');
    expect(diagram).not.toMatch(/gaze|keystroke/);
    expect(page.STEPS_NOTE).toContain('dissertation');
  });
});

describe('sketch scenes (D68)', () => {
  const scene = (id: sketch.SceneId) => sketch.SCENES.find((item) => item.id === id)!;
  const words = (id: sketch.SceneId) => strings(scene(id)).join(' ');
  /** One numbered section of facts.md, from its heading to the next one. */
  const section = (number: string) => {
    const start = FACTS.indexOf(`### ${number} `);
    const end = FACTS.indexOf('\n##', start + 1);
    return FACTS.slice(start, end);
  };

  it('has the title, the subtitle, the six home scenes, and the four teacher scenes', () => {
    expect(page.TITLE).toBe('How AI learns about people and places');
    expect(sketch.SKETCH_SUBTITLE).toBe(
      'Each scene shows where the data comes from, what the system builds from it, and who checks it.',
    );
    expect(sketch.SCENES.map((item) => item.id)).toEqual([
      'tracker',
      'dorm',
      'dining',
      'puppet',
      'reuptake',
      'city',
      'home',
      'views',
      'pris',
      'zoom',
      'context',
    ]);
    // All eleven scenes are on /scenes/ (D109; on the home page from D76 to D109), the teacher
    // scenes in a group of their own (D76, Jimmy's decision of Nov 25, 2026). The hands
    // are the puppet's and, since D89, a storyteller's own (Hands as Narrators); the home, since
    // D94, is LociVision's made-up garage shelf.
    expect(sketch.SCENE_GROUPS).toEqual([
      { label: 'Learners', scenes: ['tracker', 'dorm', 'dining'] },
      { label: 'Hands', scenes: ['puppet', 'reuptake'] },
      { label: 'City', scenes: ['city'] },
      { label: 'Home', scenes: ['home'] },
      { label: 'Teachers', scenes: ['views', 'pris', 'zoom', 'context'] },
    ]);
    expect(sketch.SCENE_GROUPS.flatMap((group) => group.scenes)).toEqual(
      sketch.SCENES.map((item) => item.id),
    );
    // The teacher support page lists the teacher scenes and links each to /scenes/.
    expect(sketch.TEACHER_SCENES).toEqual(['views', 'pris', 'zoom', 'context']);
    expect(sketch.TEACHER_SCENES_NOTE).toMatch(/on the scenes page/);
    const theme = readFileSync(
      join(ROOT, 'src', 'content', 'themes', 'teacher-support.md'),
      'utf8',
    );
    expect(theme).toMatch(/^scenes: teachers$/m);
    expect(sketch.CONTROLS.pick).toBe('Pick a scene');
    // The line over the buttons tells a visitor with no context what happens (Dec 11, 2026).
    expect(`${sketch.CONTROLS.pick}: ${sketch.CONTROLS.guide}`).toBe(
      'Pick a scene: it draws itself in under half a minute, then it is your turn. Nothing you pick leaves this browser.',
    );
    expect(sketch.CONTROLS).toMatchObject({
      skipDrawing: 'Skip drawing',
      showAll: 'Show all',
      next: 'Next scene',
      first: 'First scene',
      done: 'Step done',
    });
    // Each button shows its label on two lines, split at the comma (D79): a place, then a thing.
    for (const item of sketch.SCENES) expect(item.label.split(', '), item.id).toHaveLength(2);
  });

  it('marks the prototype, the made-up student and the simulation on screen', () => {
    expect(scene('tracker').badge).toBe('Prototype');
    expect(scene('dorm').badge).toBe('Synthetic sample');
    expect(scene('dining').badge).toBe('Synthetic sample');
    expect(scene('city').badge).toBe('Simulated');
    expect(scene('tracker').source).toContain('Unpublished prototype');
    for (const id of ['tracker', 'dorm', 'dining'] as const)
      expect(scene(id).note, id).toContain('made up');
    // The pop-up's wording is the scene's own; facts.md does not record the extension's.
    expect(scene('tracker').note).toContain('the pop-up’s question is an example');
    expect(scene('city').note).toMatch(/^Everything in this scene is simulated/);
    expect(scene('puppet').note).toContain('illustration');
    // The teacher scenes' students, experiences, words and examples are made up (facts.md §5.8).
    for (const id of ['views', 'pris', 'zoom', 'context'] as const) {
      expect(scene(id).badge, id).toBe('Synthetic sample');
      expect(scene(id).note, id).toMatch(/are made up for illustration\.$/);
    }
  });

  it('shows no numbers in the prototype scene', () => {
    expect(words('tracker')).not.toMatch(/\d/);
  });

  it('keeps each number with the meaning facts.md gives it', () => {
    const results = (id: sketch.SceneId) =>
      scene(id)
        .results.map((result) => `${result.big ?? ''} ${result.text}`)
        .join(' ');
    const both = `${sketch.CARRIED.both.big} ${sketch.CARRIED.both.text}`;
    const pinned: Array<[inFacts: RegExp, copy: string, inCopy: RegExp]> = [
      [
        /Browsing history had higher precision: 70\.0% \(SD = 18\.7\) confirmed vs\. 56\.0% \(SD = 18\.4\) for posts, the mean per student/,
        results('dorm'),
        /^70\.0% of the interests extracted from their browsing history were confirmed by the students in the study, on average/,
      ],
      [
        /70\.0% \(SD = 18\.7\) confirmed vs\. 56\.0% \(SD = 18\.4\) for posts/,
        results('dining'),
        /^56\.0% of the interests extracted from their posts were confirmed, on average, a smaller share than from browsing history/,
      ],
      [
        /Posts' explanations carried more grounded information per confirmed interest \(2\.14 vs\. 1\.58 grounded units/,
        results('dining'),
        /2\.14 grounded units of information per confirmed interest in the posts’ explanations, compared with 1\.58 for browsing history/,
      ],
      [
        /Together they added confirmed interests missing from the self-report form: 38\.2% of each participant's validated interests on average/,
        both,
        /^38\.2% of each student’s validated interests, on average: confirmed interests the two sources added that were missing from the self-report form/,
      ],
      [/32 retained after data-quality screening/, scene('dorm').source, /32 participants after/],
      // The replay with the conditions the DTRUE 2026 abstract gives (facts.md §5.3, D86).
      [
        /with simulated phone barometers in 14 neighborhoods: first three-channel confirmation 10\.8 hours into a 30-hour replay/,
        results('city'),
        /^10\.8 hours into a 30-hour simulated replay modeled on Hurricane Irma, three channels first lined up in one cell \(with simulated phone barometers\)\./,
      ],
      [
        /simulated phone barometers in 14 neighborhoods gave four confirmed cells and three open quests by hour 19; official stations alone, as in a zero-install deployment, gave one\./,
        results('city'),
        /By hour 19, simulated phone barometers in 14 neighborhoods gave four confirmed cells and three open quests; official stations alone, as in a zero-install deployment, gave one\./,
      ],
      [
        /With a citywide simulated pressure drop, confirmations mark where reports and posts coincided: mechanism behavior, not detection performance\./,
        results('city'),
        /With a citywide simulated pressure drop, confirmations mark where reports and posts coincided: mechanism behavior, not detection performance\.$/,
      ],
      [
        /perception study with 23 MTurk workers/,
        scene('puppet').summary.checkedBy,
        /^A perception study with 23 MTurk workers$/,
      ],
    ];
    for (const [inFacts, copy, inCopy] of pinned) {
      expect(FACTS_LINE, String(inFacts)).toMatch(inFacts);
      expect(copy).toMatch(inCopy);
    }
    // facts.md §5.1 retires "self-report missed 38%".
    expect(strings(sketch).join(' ')).not.toMatch(/self-report (form )?missed/i);
    // The privacy protocol in facts.md's own three terms, and nothing stronger than them.
    expect(FACTS_LINE).toContain(
      'Privacy protocol: participant self-curation, sensitive-content filtering, non-retention.',
    );
    for (const id of ['dorm', 'dining'] as const) {
      expect(scene(id).note, id).toContain(
        'Privacy protocol in the study: participant self-curation, sensitive-content filtering, non-retention.',
      );
      expect(words(id), id).not.toMatch(/nothing is kept|never stored|deleted/i);
    }
  });

  it('takes the flood scene’s numbers from facts.md §5.3 only, and names no coauthor', () => {
    const civic = section('5.3');
    expect(civic).toContain('Simulated replay modeled on Hurricane Irma');
    for (const text of strings(scene('city')))
      for (const number of numbersIn(text))
        expect(inText(number, civic), `"${number}" in "${text}" is not in §5.3`).toBe(true);
    // The author list waits on Jimmy's check of the extended abstract (facts.md §5.3, VERIFY).
    // The authors as facts.md §5.3 gives them since Nov 25, 2026 (D46).
    expect(words('city')).toContain('with Jatin Verma and Ava Prator');
    // The LLM step as Jimmy confirmed it on Nov 29, 2026 (facts.md §5.3, D87): the live demo at
    // DTRUE 2026 parsed with Claude on a server, and the copy on this site uses keyword rules
    // only. The rule takes any sensor's anomaly, not only an official one (D86).
    const liveDemo =
      'For the live demo at DTRUE 2026, co-author Jatin Verma built and ran a server that sent each report and post to an LLM (Claude) to parse into a hazard event, with keyword rules as a fallback. The copy on this site has no server and uses keyword rules only.';
    const civicLine = civic.replace(/\s+/g, ' ');
    expect(civicLine).toContain(
      'an LLM step that parses citizen reports and social posts into hazard events',
    );
    expect(civicLine).toContain(`The site says it in these words: "${liveDemo}"`);
    expect(civicLine).toContain(
      '"An event is confirmed only when a sensor anomaly, a citizen report, and a social post co-occur',
    );
    // Every sentence of the scene that names the LLM: the step, and the first of the note's two
    // sentences on the live demo and the copy on this site.
    const llm = [...words('city').matchAll(/[^.]*\bLLM\b[^.]*\./g)].map((m) => m[0].trim());
    expect(llm).toEqual([
      'An LLM parses it into a hazard event.',
      'For the live demo at DTRUE 2026, co-author Jatin Verma built and ran a server that sent each report and post to an LLM (Claude) to parse into a hazard event, with keyword rules as a fallback.',
    ]);
    expect(scene('city').note.endsWith(` ${liveDemo}`)).toBe(true);
    expect(words('city')).not.toMatch(/In the design|keyword rules stand in/);
    expect(words('city')).not.toMatch(/official sensor|storm’s peak|at the peak/i);
  });

  it('describes the puppet system and the tracker as facts.md §7 does', () => {
    expect(FACTS_LINE).toMatch(
      /position from a YOLO detector.*rotation from BBC micro:bit and Aimxy IMUs over Bluetooth/,
    );
    expect(words('puppet')).toMatch(/position, from a YOLO detector/);
    expect(words('puppet')).toMatch(/rotation, from an IMU on the puppet, over Bluetooth/);
    expect(FACTS_LINE).toMatch(
      /logs clicks, scrolls, searches and WebGazer\.js gaze, maps them to page content, and asks learners two self-report questions every 60 seconds/,
    );
    expect(words('tracker')).toMatch(/logs clicks, scrolls and searches, and follows gaze/);
    expect(words('tracker')).toContain('Did you learn something in the last minute?');
    expect(words('tracker')).not.toMatch(/competition|placed|finalist|award/i);
  });

  it('gives every scene one hands-on step, with sample answers for the finished view', () => {
    expect(sketch.SCENES.map((item) => item.task.kind)).toEqual([
      'answer',
      'judge',
      'judge',
      'turn',
      'choose',
      'toggle',
      'find',
      'choose',
      'choose',
      'choose',
      // The staff room asks the visitor to sort its examples (Dec 11, 2026).
      'sort',
    ]);
    // A pick: a few options with their own outcomes, one of them the sample. The values name
    // parts of the drawing and lines of the page, so they are single lowercase words. The home
    // scene's first step is a pick too (D94).
    for (const item of sketch.SCENES) {
      const task =
        item.task.kind === 'choose' ? item.task : item.task.kind === 'find' ? item.task.find : null;
      if (!task) continue;
      const values = task.options.map((option) => option.value);
      expect(values.length, item.id).toBeGreaterThanOrEqual(2);
      expect(new Set(values).size, item.id).toBe(values.length);
      for (const value of values) expect(value, item.id).toMatch(/^[a-z]+$/);
      expect(values, item.id).toContain(task.sample);
      const labels = task.options.map((option) => option.label);
      const outcomes = task.options.map((option) => option.outcome);
      expect(new Set(labels).size, item.id).toBe(labels.length);
      expect(new Set(outcomes).size, item.id).toBe(outcomes.length);
    }
    for (const id of ['dorm', 'dining', 'home'] as const)
      for (const entry of scene(id).panel.entries)
        expect(entry.sample, `${id}: ${entry.name}`).toMatch(/^(yes|no)$/);
    // A row to sort carries the kind it was written for, and each kind has one row.
    for (const item of sketch.SCENES) {
      if (item.task.kind !== 'sort') continue;
      const kinds = item.task.kinds.map((kind) => kind.value);
      expect(item.panel.entries.map((entry) => entry.sample).sort(), item.id).toEqual(
        [...kinds].sort(),
      );
    }
    // A guess: its answer is one of the options, and every option has its own line.
    for (const item of sketch.SCENES) {
      if (item.task.kind !== 'choose' || !item.task.guess) continue;
      const values = item.task.options.map((option) => option.value);
      expect(values, item.id).toContain(item.task.guess.answer);
      expect(Object.keys(item.task.guess.said).sort(), item.id).toEqual([...values].sort());
      expect(new Set(Object.values(item.task.guess.said)).size, item.id).toBe(values.length);
    }
    const city = scene('city');
    if (city.task.kind !== 'toggle') throw new Error('the city scene toggles channels');
    expect(city.task.channels).toHaveLength(city.panel.entries.length);
    expect(city.task.verdicts).toHaveLength(city.panel.entries.length + 1);
    // One interest appears in both learner scenes: the notebook keeps it across them.
    const names = (id: sketch.SceneId) => scene(id).panel.entries.map((entry) => entry.name);
    expect(names('dining').filter((name) => names('dorm').includes(name))).toEqual(['bouldering']);
  });

  it('matches its captions to the drawings: every region and every panel row appears once', () => {
    for (const item of sketch.SCENES) {
      const drawing = DRAWINGS[item.id];
      const drawn = item.steps.flatMap((step) => (step.draw === undefined ? [] : [step.draw]));
      expect(drawn, `${item.id}: regions`).toEqual(drawing.regions.map((_, index) => index));
      const rows = item.panel.entries.length + (item.task.kind === 'answer' ? 1 : 0);
      const revealed = item.steps.flatMap((step) => step.reveal ?? []).sort((a, b) => a - b);
      expect(revealed, `${item.id}: rows`).toEqual(Array.from({ length: rows }, (_, i) => i));
      for (const step of item.steps)
        if (step.flyFrom) expect(drawing.anchors[step.flyFrom], step.flyFrom).toBeDefined();
      for (const entry of item.panel.entries) expect(GLYPHS[entry.glyph]).toBeDefined();
      // The last caption introduces the visitor's step, so nothing draws under it.
      expect(item.steps.at(-1)!.draw, item.id).toBeUndefined();
    }
  });

  it('draws every scene in under half a minute, as the line over the buttons says', () => {
    // The longest each drawing can take at its normal speed, from the times the script draws
    // with: every region's lines and colors, at least the shortest stroke for each line, the
    // wire and the cards, each row of the panel, and the pause after each caption.
    const longestMs = (item: sketch.Scene): number => {
      const drawing = DRAWINGS[item.id];
      let total = 0;
      for (const step of item.steps) {
        if (step.draw !== undefined) {
          const region = drawing.regions[step.draw]!;
          const strokes = region.shapes
            .filter((shape) => !shape.fill)
            .reduce((sum, shape) => sum + (shape.d.match(/M/g) ?? []).length, 0);
          total += region.ms + strokes * TIMING.stroke;
        }
        if (step.flyFrom) total += TIMING.wire + (step.filtered ? TIMING.cardsHeld : TIMING.cards);
        total += (step.reveal?.length ?? 0) * TIMING.row + TIMING.step;
      }
      return total;
    };
    for (const item of sketch.SCENES) expect(longestMs(item), item.id).toBeLessThan(30_000);
    expect(sketch.CONTROLS.guide).toMatch(/^it draws itself in under half a minute, /);
  });

  it('puts the visitor’s own count beside the study’s, and says nothing of right or wrong', () => {
    // Dec 11, 2026: the judging scenes give the study's share beside the visitor's own.
    const tally = (id: sketch.SceneId) => {
      const task = scene(id).task;
      if (task.kind !== 'judge') throw new Error(`${id} is a judge scene`);
      return task.tally;
    };
    expect(FACTS_LINE).toMatch(
      /70\.0% \(SD = 18\.7\) confirmed vs\. 56\.0% \(SD = 18\.4\) for posts/,
    );
    expect(FACTS_LINE).toContain('Story copy says "about 70% vs. 56%".');
    expect(tally('dorm')).toBe(
      'You confirmed {n} of {total} ({pct}). Students in the study confirmed about 70% of theirs.',
    );
    expect(tally('dining')).toBe(
      'You confirmed {n} of {total} ({pct}). Students in the study confirmed about 56% of theirs.',
    );
    for (const id of ['dorm', 'dining'] as const)
      expect(tally(id), id).not.toMatch(/right|wrong|correct|better|worse|match/i);
    // The garage: what the scene says of the proposal its own first result calls wrong.
    const home = scene('home');
    if (home.task.kind !== 'find') throw new Error('the home scene is a find scene');
    const { wrong } = home.task.review;
    expect(home.panel.entries[wrong.entry]).toMatchObject({ name: 'Work gloves', sample: 'no' });
    expect(home.results[0]!.text).toContain('the “work gloves” are an old rag');
    expect(wrong.saved).toMatch(
      /^You saved the “work gloves”, but in this photo they are an old rag/,
    );
    expect(wrong.discarded).toMatch(
      /^You discarded the “work gloves”: in this photo they are an old rag, so they stay out of the record\.$/,
    );
  });

  it('has the parts that the hands-on steps move, and drawings made of path data only', () => {
    const parts = (id: sketch.SceneId) =>
      new Set(
        DRAWINGS[id].regions.flatMap((region) =>
          region.shapes.flatMap((shape) => (shape.part ? [shape.part] : [])),
        ),
      );
    for (const part of ['puppet', 'avatar']) {
      expect(parts('puppet').has(part), part).toBe(true);
      expect(DRAWINGS.puppet.anchors[part], part).toBeDefined();
    }
    const city = scene('city');
    if (city.task.kind !== 'toggle') throw new Error('the city scene toggles channels');
    for (const channel of city.task.channels)
      expect(parts('city').has(channel.part), channel.part).toBe(true);
    for (const part of ['cell', 'cell-tick', 'cell-hatch'])
      expect(parts('city').has(part), part).toBe(true);
    // A pick shows the option picked in the drawing: each option has parts of its own, and no
    // other scene has such parts.
    for (const item of sketch.SCENES) {
      const picks = [...parts(item.id)].filter((part) => part.startsWith('pick-')).sort();
      const options =
        item.task.kind === 'choose'
          ? item.task.options.map((option) => `pick-${option.value}`)
          : item.task.kind === 'find'
            ? item.task.find.options.map((option) => `pick-${option.value}`)
            : item.task.kind === 'sort'
              ? item.task.kinds.map((kind) => `pick-${kind.value}`)
              : [];
      expect(picks, item.id).toEqual(options.sort());
      // Each option is drawn in line as well as color: fills disappear in forced colors.
      for (const part of picks)
        expect(
          DRAWINGS[item.id].regions.some((region) =>
            region.shapes.some((shape) => shape.part === part && shape.stroke),
          ),
          `${item.id}: ${part}`,
        ).toBe(true);
    }
    for (const [id, drawing] of Object.entries(DRAWINGS)) {
      for (const region of drawing.regions) {
        expect(region.ms, id).toBeGreaterThan(0);
        for (const shape of region.shapes) {
          expect(shape.d, id).toMatch(/^M[MLCZ\d ,.-]+$/);
          expect(Boolean(shape.fill) !== Boolean(shape.stroke), `${id}: ${shape.d}`).toBe(true);
          // Every point is on the 800 × 450 canvas: x then y, in pairs.
          const numbers = (shape.d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
          expect(numbers.length % 2, `${id}: ${shape.d}`).toBe(0);
          numbers.forEach((value, index) => {
            expect(value, `${id}: ${shape.d}`).toBeGreaterThanOrEqual(0);
            expect(value, `${id}: ${shape.d}`).toBeLessThanOrEqual(
              index % 2 === 0 ? CANVAS.width : CANVAS.height,
            );
          });
        }
      }
    }
  });
});

describe('the Hands as Narrators scene (D89)', () => {
  const scene = sketch.SCENES.find((item) => item.id === 'reuptake')!;
  const words = strings(scene).join(' ');
  /** facts.md §5.4, the paper's numbers and words, on one line without emphasis marks. */
  const S5_4 = (() => {
    const start = FACTS.indexOf('### 5.4 ');
    return FACTS.slice(start, FACTS.indexOf('\n### 5.5 ', start))
      .replace(/[*_]/g, '')
      .replace(/\s+/g, ' ');
  })();
  const results = scene.results.map((result) => `${result.big ?? ''} ${result.text}`).join(' ');
  const task = scene.task;
  if (task.kind !== 'choose') throw new Error('the Hands as Narrators scene is a choose scene');
  const outcome = (value: string) => task.options.find((option) => option.value === value)!.outcome;

  it('sits in the Hands group after the puppet, with a place and a thing of its own', () => {
    const hands = sketch.SCENE_GROUPS.find((group) => group.label === 'Hands')!;
    expect(hands.scenes).toEqual(['puppet', 'reuptake']);
    expect(scene.label).toBe('Story, webcam');
    const labels = sketch.SCENES.map((item) => item.label);
    expect(new Set(labels).size).toBe(labels.length);
    expect(scene.paper).toBe('icids-2026-hands-as-narrators');
    // After the paper, the platform its study ran on, which has a page of its own.
    expect(scene.platform).toBe('gaze-log-platform');
    expect(existsSync(join(ROOT, 'src', 'content', 'builds', 'gaze-log-platform.md'))).toBe(true);
    expect(sketch.CONTROLS.platform).toBe('Platform:');
    for (const other of sketch.SCENES)
      if (other.id !== 'reuptake') expect(other.platform, other.id).toBeUndefined();
    expect(scene.source).toMatch(/\(ICIDS 2026\)\.$/);
    // The note says the drawing is made up, and keeps the paper's two cautions.
    expect(scene.note).toMatch(/^The drawing is an illustration, not a picture of the study: /);
    expect(scene.note).toContain('the hands and their story are made up for it');
    expect(scene.note).toContain('The researchers inferred the reasons from what writers did');
    expect(scene.note).toContain('the study did not measure story quality');
    expect(S5_4).toContain('story quality was not measured');
    expect(S5_4).toContain('That reliability is agreement between coders, not the participants');
  });

  it('takes every number from facts.md §5.4, the paper as Jimmy sent it', () => {
    expect(S5_4).toContain("Source: the authors' copy Jimmy sent on Nov 28, 2026");
    for (const text of strings(scene))
      for (const number of numbersIn(text))
        expect(inText(number, S5_4), `"${number}" in "${text}" is not in §5.4`).toBe(true);
    // The paper's seconds per drag and of dragging per session do not agree with its other
    // times; they wait on Jimmy (facts.md §5.4), so the scene gives the count of drags only.
    expect(S5_4).toContain('`TODO(jimmy)`: which drag figures are right?');
    expect(words).not.toMatch(/\b(6\.5|22\.1)\b/);
  });

  it('keeps each number with the meaning the paper gives it', () => {
    const pinned: Array<[inFacts: RegExp, copy: string, inCopy: RegExp]> = [
      [
        /sustained reuptake took 210\.6 s per participant \(SD 14\.7\) of 838\.5 s of writing \(SD 389\.3\): "roughly a quarter of total writing time"/,
        results,
        /^Roughly a quarter of total writing time went to the return trip: /,
      ],
      [
        /Sustained episodes last longer than one second.*on average 11\.9 sustained episodes per participant \(SD 1\.7\), 17\.7 s each \(SD 8\.4\)/,
        results,
        /on average 11\.9 returns per writer that lasted more than a second, about 17\.7 seconds each\./,
      ],
      [
        /Recurrent, 13 of 24 \(watched the video through once, began writing, then returned to it as the need arose\); Concurrent, 7 of 24 \(let the video keep playing and wrote slightly behind it\); Holistic, 2 of 24 \(one complete pass before writing began\); Specific, 2 of 24 \(paused at particular moments before writing\)/,
        results,
        /13 of 24 writers watched the video through once, began writing, and went back as the need arose\. Of the rest, 7 wrote while it played, 2 watched it all before writing, and 2 paused only at particular moments\./,
      ],
      [
        /reaching a desired point in the video took 3\.4 drags on average \(SD 1\.3\); per episode, two drags in 21\.8% of cases, three in 32\.7%, four in 35\.4% and five in 10\.1%, three or four together 68\.1%\. "Navigation, in other words, was not a quick preamble to reuptake but a substantial part of it\."/,
        results,
        /3\.4 drags on average to reach one moment of the linear video: navigation was not a quick preamble to the return trip but a substantial part of it\.$/,
      ],
      [
        /forgot details 249 \(62\.7%\), by far the most common.*Participants also re-forgot ideas they had recovered earlier in the same session, once their attention shifted to wording, spelling and grammar\./,
        outcome('forgot'),
        /^Forgot details: 249 of 397 episodes \(62\.7%\), by far the most common\. Writers even re-forgot ideas they had recovered in the same session, once wording, spelling and grammar took their attention\.$/,
      ],
      [
        /organize connections 55 \(28 sustained, 27 cursory: paused writing, found related elements, went on writing, in 24 of them at a different location\)/,
        outcome('organize'),
        /^Organize connections: 55 of 397 episodes\. The writer paused, found related elements in the video, and went on writing, at times in another place\.$/,
      ],
      [
        /confirm completion 49 \(36 of them cursory: after a paragraph, a brief glance to verify what was already known\)/,
        outcome('confirm'),
        /^Confirm completion: 49 of 397 episodes, 36 of them a second or less: after a paragraph, a quick look to verify what was already known, then on\.$/,
      ],
      [
        /improve quality 37 \(24 cursory, 13 sustained: stopped writing, watched the video, reworked the writing\)/,
        outcome('quality'),
        /^Improve quality: 37 of 397 episodes, 24 of them a second or less: the writer stopped, checked the video and reworked the wording\.$/,
      ],
      [
        /distraction 7 \(all sustained: a stretch of neither watching nor writing, then the video again\)/,
        outcome('distraction'),
        /^Distraction: 7 of 397 episodes, all longer than a second: after a stretch of neither watching nor writing, the writer went back to the video to pick up the story\.$/,
      ],
      [
        /Sustained episodes last longer than one second, cursory ones one second or less/,
        `${outcome('confirm')} ${outcome('quality')}`,
        /36 of them a second or less.*24 of them a second or less/,
      ],
      [
        /A shift of gaze to the video, paired with a concurrent logged event \(a drag, pause, play or keystroke\), marks an episode of idea reuptake, so each episode is anchored to a recorded event rather than to webcam gaze, which is spatially noisy, alone\. .*the reason for each episode, inferred from the sequence of those codes, was double-coded by two coders \(Cohen's κ = \.87\)/,
        scene.summary.checkedBy,
        /^A second coder \(Cohen’s κ = \.87\), with each return anchored to a logged event to offset webcam gaze noise$/,
      ],
      // The researchers built the returns and their reasons, by hand, from the screen
      // recordings; the platform only logged (the section is about what a system builds, so the
      // scene says who did it).
      [
        /the researchers coded the episodes by hand, from repeated viewing of the screen recordings .*; the platform logged the events and the gaze, and did not find episodes or reasons\./,
        scene.summary.builds,
        /^The researchers’ coding of the screen recordings: each return to the recording, with a reason inferred from behavior$/,
      ],
      [
        /They were told they would write the story a week later and could refer back to the recording, so they were not asked to memorize it\./,
        scene.steps[2]!.line,
        /^They are told they will write the story a week later and can go back to the recording, so they need not memorize it\.$/,
      ],
      [
        /acting out story events with their hands while narrating, in front of a webcam/,
        scene.steps[1]!.line,
        /acts it out with their hands while narrating\. This is hand enactment\.$/,
      ],
      [
        /a web platform played their own enactment video on one side of the screen and a free-text writing pane on the other, with play, pause and a draggable timeline scrubber; every transport action and keystroke was time-stamped and logged alongside a gaze stream that WebGazer\.js infers from the webcam/,
        `${scene.steps[3]!.line} ${scene.steps[4]!.line}`,
        /their own video on one side of the screen, a pane for writing on the other\. The platform logs every play, pause, drag and keystroke, and follows their gaze through the webcam\./,
      ],
      [
        /a two-part online study via Zoom with 24 university participants/,
        scene.source,
        /a two-part online study with 24 university students/,
      ],
      [
        /Funding \(Acknowledgments\): NSF grant 1736225, To Enact, To Tell, To Write/,
        scene.source,
        /funded by the NSF project To Enact, To Tell, To Write/,
      ],
    ];
    for (const [inFacts, copy, inCopy] of pinned) {
      expect(S5_4, String(inFacts)).toMatch(inFacts);
      expect(copy).toMatch(inCopy);
    }
    // "Checked by" in the words of the study platform's row in facts.md §7 too.
    expect(FACTS_LINE).toMatch(
      /\| Gaze \+ interaction-log study platform \| ICIDS 2026 study .*each inferred episode anchored to a logged event to offset webcam gaze noise/,
    );
  });

  it('offers the paper’s five reasons, with counts that add up to its 397 episodes', () => {
    expect(task.options.map((option) => [option.value, option.label])).toEqual([
      ['forgot', 'Forgot details'],
      ['organize', 'Organize connections'],
      ['confirm', 'Confirm completion'],
      ['quality', 'Improve quality'],
      ['distraction', 'Distraction'],
    ]);
    // The most common reason is the sample, shown without JavaScript and after "Show all".
    expect(task.sample).toBe('forgot');
    const counts = task.options.map((option) => {
      const match = /^(.+?): (\d+) of 397 episodes\b/.exec(option.outcome);
      expect(match, option.value).not.toBeNull();
      expect(match![1], option.value).toBe(option.label);
      return Number(match![2]);
    });
    expect(counts).toEqual([249, 55, 49, 37, 7]);
    expect(counts.reduce((sum, n) => sum + n, 0)).toBe(397);
    expect(S5_4).toMatch(/285 sustained and 112 cursory episodes in all, 397\b/);
    // The panel lists what the platform logged, as §5.4 gives it.
    expect(scene.panel.entries.map((entry) => entry.name)).toEqual([
      'Play and pause',
      'Drag',
      'Keystrokes',
      'Gaze',
    ]);
    expect(words).toContain('WebGazer.js');
  });

  it('asks for a guess first, and answers it with the study’s most common reason (Dec 11, 2026)', () => {
    expect(task.question).toBe('Which reason do you think was most common?');
    expect(task.prompt).toBe(
      'Guess first: pick a reason and check your guess. Then pick any reason to see how often the study inferred it.',
    );
    // The guess is made with a button, so the arrow keys can reach every option first.
    expect(sketch.CONTROLS.check).toBe('Check my guess');
    const guess = task.guess!;
    // The answer is the reason with the largest count, which §5.4 calls by far the most common.
    expect(guess.answer).toBe('forgot');
    expect(S5_4).toMatch(/forgot details 249 \(62\.7%\), by far the most common/);
    expect(guess.said.forgot).toBe(
      'Your guess matches the study: Forgot details was by far the most common reason, 249 of 397 episodes.',
    );
    for (const option of task.options) {
      if (option.value === 'forgot') continue;
      expect(guess.said[option.value], option.value).toBe(
        `You guessed ${option.label}. In the study, the most common reason was Forgot details: 249 of 397 episodes.`,
      );
    }
    expect(guess.shown).toBe('The study’s answer: Forgot details, 249 of 397 episodes.');
    expect(scene.locked).toBe('Make your guess to see what the study found.');
    // Each reason's line gives its count, so it waits for the guess; then all five counts show
    // together, the guess marked (the audit's proposal, which Jimmy approved on Dec 11, 2026).
    expect(guess.outcomesAfter).toBe(true);
    expect(guess.counts).toEqual({
      caption: 'Reasons the study inferred, of 397 episodes',
      of: 397,
      values: { forgot: 249, organize: 55, confirm: 49, quality: 37, distraction: 7 },
    });
    expect(S5_4).toContain(
      'Five reasons (§6.3, Table 3), of the 397 episodes: forgot details 249 (',
    );
    for (const [reason, count] of [
      ['organize connections', 55],
      ['confirm completion', 49],
      ['improve quality', 37],
      ['distraction', 7],
    ] as const)
      expect(S5_4, reason).toContain(`${reason} ${count} (`);
    // The counts are the ones each reason's own line gives, and they add up to the 397.
    for (const option of task.options)
      expect(option.outcome, option.value).toContain(
        `: ${guess.counts!.values[option.value]} of 397 episodes`,
      );
    expect(Object.values(guess.counts!.values).reduce((sum, n) => sum + n, 0)).toBe(397);
    expect(sketch.CONTROLS.yourGuess).toBe('your guess');
  });

  it('draws adult hands and objects only: no child, and a story made up for the site', () => {
    // The scene's own words name no person but "a student" and "the writer", and no animal but
    // the rabbit of the made-up story.
    const people =
      /\b(child|children|kid|kids|girl|boy|baby|toddler|son|daughter|cat|dog|bird|fox|bear|deer|horse|mouse|duck|fish|owl|wolf|squirrel)s?\b/i;
    expect(words).not.toMatch(people);
    expect(scene.alt).toMatch(/two hands act out a story/);
    expect(scene.alt).toContain('two trees and a rabbit');
    // The drawing's own source block, comments included, says what it shows; it names no person
    // and no other animal, and it records that nothing in it is traced.
    const source = readFileSync(join(ROOT, 'src', 'data', 'sketch-drawings.ts'), 'utf8');
    const start = source.indexOf('// Hands as Narrators (D89)');
    const end = source.indexOf('\n  city: {', start);
    expect(start).toBeGreaterThan(-1);
    const block = source.slice(start, end);
    expect(block).toContain('  reuptake: {');
    expect(block).toMatch(/nothing in it is traced from the paper's figures/);
    expect(block).toContain('Adult hands and objects only');
    expect(block).toContain('two trees and a rabbit');
    expect(block).not.toMatch(people);
    // facts.md §5.8 records it: no child, and a story made up for the site.
    const scenes = FACTS.slice(FACTS.indexOf('### 5.8 '), FACTS.indexOf('### 5.9 ')).replace(
      /\s+/g,
      ' ',
    );
    expect(scenes).toContain(
      "The drawing shows no child, and its story (two trees and a rabbit) is made up for the site; it echoes nothing from the paper's figures, the video or its thumbnail.",
    );
    // Four regions, each opened by a comment that says what it draws, in story order: the
    // table and the webcam, the hands and their story, a week later, the screen of part two.
    expect(DRAWINGS.reuptake.regions).toHaveLength(4);
    const opens = [
      '// Part one: a long table, and a webcam',
      '// Two hands act out the story over the table',
      '// A calendar: a day marked, and the same day a week later',
      '// Part two: a screen with the writing pane',
    ].map((comment) => block.indexOf(comment));
    expect(opens.every((index) => index > -1)).toBe(true);
    expect([...opens].sort((a, b) => a - b)).toEqual(opens);
  });

  it('marks each reason on the screen, in line as well as color', () => {
    const shapes = DRAWINGS.reuptake.regions.flatMap((region) => region.shapes);
    for (const option of task.options) {
      const part = `pick-${option.value}`;
      const lines = shapes.filter((shape) => shape.part === part && shape.stroke);
      expect(lines.length, part).toBeGreaterThan(0);
      // On the screen of part two, or beside it: right of the calendar.
      for (const shape of lines) {
        const xs = (shape.d.match(/-?\d+(?:\.\d+)?/g) ?? [])
          .map(Number)
          .filter((_, index) => index % 2 === 0);
        expect(Math.min(...xs), part).toBeGreaterThan(470);
      }
    }
    /** The points of a path (its commands are M, L and C only, so the numbers come in pairs). */
    const points = (d: string) => {
      const numbers = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
      return numbers.flatMap((x, index) => (index % 2 === 0 ? [[x, numbers[index + 1]!]] : []));
    };
    // Inside the margins the other drawings keep, so no mark sits at the card's edge.
    for (const shape of shapes)
      for (const [x, y] of points(shape.d)) {
        expect(x, shape.part ?? shape.d.slice(0, 20)).toBeGreaterThanOrEqual(30);
        expect(x, shape.part ?? shape.d.slice(0, 20)).toBeLessThanOrEqual(782);
        expect(y, shape.part ?? shape.d.slice(0, 20)).toBeGreaterThanOrEqual(20);
      }
    const strokes = (part: string) =>
      shapes.filter((shape) => shape.part === part && shape.stroke).flatMap((s) => points(s.d));
    // The cursor dragged back hops along the timeline, clear of the video's frame above it.
    const frame = shapes.find((shape) => shape.d.includes('M626 72 '))!;
    const frameBottom = Math.max(
      ...points(frame.d.slice(frame.d.indexOf('M626 72 '))).map(([, y]) => y),
    );
    expect(Math.min(...strokes('pick-forgot').map(([, y]) => y))).toBeGreaterThanOrEqual(
      frameBottom + 5,
    );
    // The line struck out is crossed, above and below the text line it strikes (y 149 to 150).
    const strike = strokes('pick-quality').filter(([x, y]) => x <= 596 && y < 156);
    expect(Math.min(...strike.map(([, y]) => y))).toBeLessThan(147);
    expect(Math.max(...strike.map(([, y]) => y))).toBeGreaterThan(152);
  });
});

describe('the LociVision scene, a made-up garage shelf (D94)', () => {
  const scene = sketch.SCENES.find((item) => item.id === 'home')!;
  // "4 × 4" is held together with no-break spaces; read as plain spaces.
  const words = strings(scene)
    .join(' ')
    .replace(/\u00A0/g, ' ');
  const task = scene.task;
  if (task.kind !== 'find') throw new Error('the home scene is a find scene');
  /** facts.md §7's LociVision block, on one line without emphasis marks. */
  const LOCI = (() => {
    const start = FACTS.indexOf('LociVision (D92). Source:');
    return FACTS.slice(start, FACTS.indexOf('Development clips (D85)', start))
      .replace(/[*_`]/g, '')
      .replace(/\s+/g, ' ');
  })();
  const parts = new Set(
    DRAWINGS.home.regions.flatMap((region) =>
      region.shapes.flatMap((shape) => (shape.part ? [shape.part] : [])),
    ),
  );

  it('has a group of its own after the city, and says that the home is made up', () => {
    const home = sketch.SCENE_GROUPS.find((group) => group.label === 'Home')!;
    expect(home.scenes).toEqual(['home']);
    const labels = sketch.SCENE_GROUPS.map((group) => group.label);
    expect(labels.indexOf('Home')).toBe(labels.indexOf('City') + 1);
    expect(scene.label).toBe('Garage, shelf');
    expect(scene.badge).toBe('Made-up home');
    expect(scene.note).toBe(
      'The home, its shelf and its things are made up, and the drawing is an illustration.',
    );
    // No paper: the scene links LociVision's build page, which links the demo (D94, D101).
    expect(scene.paper).toBeUndefined();
    expect(scene.build).toBe('locivision');
    expect(existsSync(join(ROOT, 'src', 'content', 'builds', 'locivision.md'))).toBe(true);
    expect(sketch.CONTROLS.build).toBe('Try it:');
  });

  it('asks for two steps: a review of what Claude proposes, then something to find', () => {
    expect(task.prompt).toBe(
      'Confirm or discard each thing Claude proposes from the new photo. Then pick something to find.',
    );
    // The proposals: two right, and one wrong, the rag Claude takes for work gloves, whose
    // sample answer is to discard it.
    expect(scene.panel.title).toBe('What Claude proposes');
    expect(scene.panel.entries.map((entry) => [entry.name, entry.sample])).toEqual([
      ['Paint cans', 'yes'],
      ['Work gloves', 'no'],
      ['Extension cord', 'yes'],
    ]);
    for (const entry of scene.panel.entries)
      expect(entry.why, entry.name).toMatch(/cells? [A-D][1-4]/);
    expect(task.review).toMatchObject({ yes: 'Confirm', no: 'Discard' });
    expect(task.review.tally).toBe('You saved {n} of {total} proposals.');
    // The things to find: one buried behind a box, one in plain view, one missing.
    expect(task.find.options.map((option) => option.value)).toEqual(['battery', 'bulbs', 'pump']);
    expect(task.find.sample).toBe('battery');
    const outcome = (value: string) =>
      task.find.options.find((option) => option.value === value)!.outcome;
    expect(outcome('battery')).toContain('behind the orange box');
    expect(outcome('battery')).toContain('buried, not gone');
    expect(outcome('pump')).toMatch(/^Bike pump: missing\./);
    expect(scene.results[0]!.text).toContain('the “work gloves” are an old rag');
  });

  it('draws each proposal as a dashed box that a confirmation turns solid', () => {
    scene.panel.entries.forEach((_, index) => {
      expect(parts.has(`draft-${index}`), `draft-${index}`).toBe(true);
      expect(parts.has(`saved-${index}`), `saved-${index}`).toBe(true);
    });
    for (const region of DRAWINGS.home.regions)
      for (const shape of region.shapes) {
        if (shape.part?.startsWith('draft-')) {
          // Dashes: many short strokes, so the box reads as a draft without a dash style.
          expect(shape.d.match(/M/g)!.length, shape.part).toBeGreaterThan(8);
          expect(shape.stroke, shape.part).toBe('ink');
        }
        if (shape.part?.startsWith('saved-')) {
          // A closed box and a tick: the state is in the line, not a color.
          expect(shape.d, shape.part).toMatch(/Z M[\d. ]+ L[\d. ]+ L[\d. ]+$/);
          expect(shape.stroke, shape.part).toBe('ink');
        }
      }
    expect(DRAWINGS.home.anchors.photo).toBeDefined();
  });

  it('says about LociVision only what facts.md §7 says', () => {
    expect(LOCI).toContain('Status: system built; evaluation not started');
    // D102: the offline retrieval test is not a study with people, which has not started.
    expect(LOCI).toContain('the site says "no user study yet" instead of "evaluation not started"');
    expect(words).toContain('no user study has started');
    expect(words).not.toContain('evaluation has not started');
    expect(LOCI).toContain('nothing is saved until the owner confirms');
    expect(words).toContain('Nothing is saved until the owner confirms it.');
    expect(LOCI).toContain('rate-limited to 10 photo analyses per hour per IP');
    // D101: the public demo of Dec 4, 2026, in the words the site uses (facts.md §7).
    expect(LOCI).toContain('10 photos per hour per IP address');
    expect(words).toContain('10 photos an hour per IP address in the public demo');
    expect(LOCI).toContain('a made-up household and floor plan');
    expect(LOCI).toContain('four real photos of everyday spaces');
    expect(LOCI).toContain('readings Claude made in advance');
    expect(words).toContain(
      'Its household is made up; it opens with sample photos, four of them real, and readings Claude made in advance.',
    );
    // The static demo is retired: the scene says nothing of a demo that calls no model.
    expect(words).not.toMatch(/calls no model|runs in your browser|live version/);
    expect(LOCI).toContain('Built with: Claude Code');
    expect(scene.source).toContain('built with Claude Code');
    expect(LOCI).toContain('a 4 × 4 grid');
    expect(words).toContain('a 4 × 4 grid');
    expect(LOCI).toContain('buried, not gone');
  });

  it('names no person but the owner, and uses no em dash', () => {
    expect(words).not.toMatch(
      /\b(kids?|child(ren)?|partner|grandparents?|family|daughter|son|wife|husband|baby|mom|dad)\b/i,
    );
    expect(words).not.toContain('—');
    expect(scene.alt).not.toMatch(/\b(person|people|man|woman|face)\b/i);
  });
});

describe('the papers the scenes come from, and the teacher scenes (D73)', () => {
  const scene = (id: sketch.SceneId) => sketch.SCENES.find((item) => item.id === id)!;
  const words = (id: sketch.SceneId) => strings(scene(id)).join(' ');
  const publications = parseYaml(
    readFileSync(join(ROOT, 'src', 'content', 'publications.yaml'), 'utf8'),
  ) as Array<{
    id: string;
    type: string;
    verify?: boolean;
    year?: number;
    venue: string;
    url?: string;
    award?: string;
    factsNumber?: number;
  }>;
  const listed = (id: string) =>
    publications.find((pub) => pub.id === id && pub.type !== 'in-preparation' && !pub.verify);

  it('names the paper of every scene that comes from one, and it is listed on the site', () => {
    expect(Object.fromEntries(sketch.SCENES.map((item) => [item.id, item.paper ?? null]))).toEqual({
      tracker: null,
      dorm: 'icalt-2026-interest-extraction',
      dining: 'icalt-2026-interest-extraction',
      puppet: 'hcii-2021-puppet-system',
      reuptake: 'icids-2026-hands-as-narrators',
      city: 'dtrue-2026-csudt-framework',
      // LociVision has no paper yet: the scene links its build page instead (D94).
      home: null,
      views: 'icalt-2021-visual-efficiency',
      // The Kinect scene is PRIS's in-person pilot, which the paper does not report (D75).
      pris: null,
      zoom: 'hcii-2022-information-retrieval',
      context: 'icalt-2023-context-for-contextualizing',
    });
    for (const item of sketch.SCENES) {
      if (!item.paper) continue;
      const paper = listed(item.paper);
      expect(paper, item.id).toBeDefined();
      // The scene's source line names the same work: its year, at least.
      expect(item.source, item.id).toContain(String(paper!.year));
    }
  });

  it('links each paper to its DOI as facts.md §6 gives it, and DTRUE 2026 to nothing yet', () => {
    for (const pub of publications) {
      if (!pub.url) continue;
      const doi = /^https:\/\/doi\.org\/(10\.\d{4,}\/\S+)$/.exec(pub.url);
      expect(doi, pub.id).not.toBeNull();
      // In the paper's own entry of facts.md §6, whole (not a prefix of a longer DOI).
      const section = FACTS.slice(FACTS.indexOf('## 6. Publications'), FACTS.indexOf('## 7. '));
      const n = (pub as { factsNumber?: number }).factsNumber;
      const entry =
        new RegExp(`\\n${n}\\. \\*?[\\s\\S]*?(?=\\n\\d+\\. |\\n\\n)`).exec(section)?.[0] ?? '';
      expect(entry.replace(/\s+/g, ' '), pub.id).toMatch(
        new RegExp(`DOI ${doi![1]!.replace(/[.()]/g, '\\$&')}(?=[.\\s(]|$)`),
      );
    }
    for (const id of [
      'icalt-2026-interest-extraction',
      'hcii-2021-puppet-system',
      'icids-2026-hands-as-narrators',
      'icalt-2021-visual-efficiency',
      'hcii-2022-information-retrieval',
      'icalt-2023-context-for-contextualizing',
    ])
      expect(listed(id)!.url, id).toMatch(/^https:\/\/doi\.org\//);
    // No link was found for the DTRUE 2026 extended abstract; it is cited without one.
    expect(listed('dtrue-2026-csudt-framework')!.url).toBeUndefined();
  });

  it('gives the teacher papers only the recognition facts.md §5.5 allows, in Jimmy’s wording (D77)', () => {
    expect(listed('icalt-2021-visual-efficiency')!.award).toBe('Best Short Paper nomination');
    for (const id of ['icalt-2023-context-for-contextualizing', 'hcii-2022-information-retrieval'])
      expect(listed(id)!.award, id).toBeUndefined();
    expect(FACTS_LINE).toContain(
      "Recognition: mention only ICALT 2021's Best Short Paper nomination, in Jimmy's wording of Nov 28, 2026",
    );
    expect(FACTS_LINE).toContain(
      'Best Short Paper nomination, 21st IEEE International Conference on Advanced Learning Technologies (ICALT 2021), for §6 [5]',
    );
    // The scenes' own words name no award: the "Classroom, tablet" scene shows ICALT 2021's in
    // the reference under it, which comes from publications.yaml.
    for (const id of ['views', 'pris', 'zoom', 'context'] as const)
      expect(words(id), id).not.toMatch(/award|best paper|nominat|mention/i);
    // What the site is built from (pages, data, content, the Q&A library, the word cloud) writes
    // it as Jimmy did, never as the wording he held back on Nov 25, 2026 ("Nomination"), and only
    // in these places.
    const sources = (dir: string): string[] =>
      readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory()
          ? sources(join(dir, entry.name))
          : /\.(astro|ts|md|mdx|ya?ml|json)$/.test(entry.name)
            ? [join(dir, entry.name)]
            : [],
      );
    const mentions: Record<string, number> = {};
    for (const file of [
      ...sources('src'),
      join('content', 'qa-library.yaml'),
      // The word cloud (the research overview's since D109), which names no recognition for the teacher papers.
      join('content', 'wordcloud.yaml'),
    ])
      for (const [text] of readFileSync(join(ROOT, file), 'utf8').matchAll(
        /(?:\w+\s+)?short\s+paper\s+nominat\w*/gi,
      )) {
        expect(text.replace(/\s+/g, ' '), file).toBe('Best Short Paper nomination');
        mentions[file] = (mentions[file] ?? 0) + 1;
      }
    expect(mentions).toEqual({
      [join('src', 'content', 'publications.yaml')]: 1,
      [join('src', 'content', 'themes', 'teacher-support.md')]: 1,
      // The CV's honors and its timeline.
      [join('src', 'data', 'cv.ts')]: 2,
      [join('src', 'data', 'learners-teachers.ts')]: 1,
      // The answers on teacher tools and on awards.
      [join('content', 'qa-library.yaml')]: 2,
      // The capability map's entry on the teacher papers (D122): its key fact and its first fact.
      [join('src', 'data', 'capabilityMatrix.json')]: 2,
    });
    // Each mention sits with ICALT 2021's paper; the other teacher papers' lines name no award.
    const recognized = (text: string) => /award|best\s+(?:short\s+)?paper|nominat/i.test(text);
    /** A CV line about a nomination, or about one of the teacher papers' conferences. */
    const teacherPaper = (text: string) => /nominat|ICALT|HCI International|HCII/i.test(text);
    expect(
      page.TEACHER_ITEMS.filter((item) => recognized(`${item.lead} ${item.text}`)).map(
        (item) => item.where,
      ),
    ).toEqual(['IEEE ICALT 2021']);
    expect(HONORS.filter(teacherPaper)).toEqual([
      'Best Short Paper nomination, 21st IEEE International Conference on Advanced Learning Technologies (ICALT 2021): “Enhancing the Visual Efficiency for Communicating Students’ Personal Relevant Information”, with Sharon Lynn Chu',
    ]);
    expect(
      TIMELINE.flatMap((group) => group.items).filter((item) => teacherPaper(item.label)),
    ).toEqual([{ label: 'Best Short Paper nomination, IEEE ICALT', start: '2021', when: '2021' }]);
    const themeLines = readFileSync(
      join(ROOT, 'src', 'content', 'themes', 'teacher-support.md'),
      'utf8',
    )
      .split(/\n(?=- )/)
      .filter(recognized);
    expect(themeLines).toHaveLength(1);
    expect(themeLines[0]).toMatch(/\(IEEE ICALT 2021\), a Best Short Paper\s+nomination\.\s*$/);
    const answers = Object.fromEntries(
      (
        parseYaml(readFileSync(join(ROOT, 'content', 'qa-library.yaml'), 'utf8')) as {
          items: Array<{ id: string; a: string }>;
        }
      ).items.map((item) => [item.id, item.a]),
    );
    expect(answers['teacher-support']).toContain(
      'His IEEE ICALT 2021 paper, a Best Short Paper nomination, compared ways to show them.',
    );
    expect(answers['teacher-support']).not.toMatch(/(?:2022|2023)[^.]*nominat/);
    expect(answers.honors).toContain('A Best Short Paper nomination at IEEE ICALT 2021.');
  });

  it('keeps the teacher scenes to what facts.md §5.5 says the papers did and found', () => {
    const results = (id: sketch.SceneId) =>
      scene(id)
        .results.map((result) => `${result.big ?? ''} ${result.text}`)
        .join(' ');
    const pinned: Array<[inFacts: RegExp, copy: string, inCopy: RegExp]> = [
      [
        /three visualizations of students' personal relevant information \(plain text, a graphical mind map, a story illustration\) in a hypothetical teaching scenario/,
        `${words('views')}`,
        /plain text, as a mind map or as a story illustration/,
      ],
      [
        /visual efficiency measured as response accuracy, response time and mental effort/,
        scene('views').summary.checkedBy,
        /^A within-subjects study of response accuracy, response time and mental effort$/,
      ],
      [
        /the story illustration and, to a lesser extent, the mind map lowered mental effort and the time needed to take in the information/,
        results('views'),
        /the story illustration, and to a lesser extent the mind map, lowered the mental effort and the time needed to take in the information/,
      ],
      [
        /PRIS, a real-time system for personalized teaching support/,
        scene('pris').source,
        /^The in-person version of PRIS, a real-time system for personalized teaching support\. The paper \(HCI International 2022\) reports the later study on Zoom, not this pilot\.$/,
      ],
      [
        /In person, first: a version of PRIS for the classroom, built and pilot-tested\..*COVID then stopped the experiment, and the paper does not report this version or mention a Kinect/,
        results('pris'),
        /^ This in-person version was built and pilot-tested\. Then COVID came, and the experiment did not go on\. The study the paper reports ran later, in simulated online classes on Zoom/,
      ],
      [
        /On Zoom, later: the study the paper reports/,
        scene('zoom').source,
        /^PRIS in simulated online classes on Zoom: the study the paper reports \(HCI International 2022\)\.$/,
      ],
      [
        /Simulated online classes on Zoom: each of the 8 participants \(university students\) taught as the teacher, and 4 researchers acted as the students/,
        results('zoom'),
        /^8 participants each taught as the teacher in simulated online classes on Zoom, and four researchers played the students\./,
      ],
      [
        /compared with notecards, it showed better usability, lower teacher cognitive load and more frequent personalized teaching behaviors/,
        results('zoom'),
        /PRIS was compared with notecards\. With PRIS, usability was better, the teacher’s cognitive load was lower, and personalized teaching happened more often/,
      ],
      [
        /PRIS took the teacher's voice from the laptop's microphone; speech recognition \(Microsoft Azure\) and keyword matching showed the teacher students' personally relevant information/,
        words('zoom'),
        /The laptop’s microphone picks up the teacher’s voice\. .*Speech recognition turns the teacher’s words into text, in real time\. .*Keyword matching finds students’ personal information that relates to those words, and PRIS shows it to the teacher\./,
      ],
      [
        /It used a Kinect for speech and position recognition in a classroom/,
        words('pris'),
        /A Kinect sensor picks up what the teacher says/,
      ],
      [
        /The Kinect tracked the teacher's position, because where the teacher stands in the classroom matters/,
        words('pris'),
        /A Kinect sensor picks up what the teacher says and where the teacher stands\./,
      ],
      [
        /focus groups with teachers about contextualizing; three categories of context \(time, activity, location\), tied to the lesson and to students' prior experiences; design implications for adaptive teacher support systems/,
        results('context'),
        /^ From the focus groups, the paper identifies three categories of context, time, activity and location, each tied to the lesson and to students’ prior experiences\..*design implications for adaptive teacher support systems/,
      ],
    ];
    for (const [inFacts, copy, inCopy] of pinned) {
      expect(FACTS_LINE, String(inFacts)).toMatch(inFacts);
      expect(copy).toMatch(inCopy);
    }
    // No numbers of their own: the papers' numbers are not in facts.md. The Zoom scene gives
    // the study's 8 participants (facts.md §5.5 and §5.10), and no other number.
    for (const id of ['views', 'pris', 'context'] as const)
      for (const text of strings(scene(id)))
        expect(text.replace(/\b(2021|2022|2023)\b/g, ''), `${id}: ${text}`).not.toMatch(/\d/);
    for (const text of strings(scene('zoom')))
      expect(text.replace(/\b2022\b/g, '').replace(/\b8\b/g, ''), text).not.toMatch(/\d/);
    expect(FACTS_LINE).toMatch(/\| 8 participants teaching simulated online classes \|/);
  });

  it('asks for a guess in the tablet scene, and answers it with the study’s result (Dec 11, 2026)', () => {
    const task = scene('views').task;
    if (task.kind !== 'choose' || !task.guess) throw new Error('the tablet scene asks for a guess');
    expect(task.question).toBe(
      'Which view do you expect to take in with the least time and effort?',
    );
    expect(task.guess.answer).toBe('story');
    // facts.md §5.5: the story illustration and, to a lesser extent, the mind map lowered mental
    // effort and the time needed. Each line says that, and only that, in the scene's words.
    expect(FACTS_LINE).toMatch(
      /the story illustration and, to a lesser extent, the mind map lowered mental effort and the time needed to take in the information/,
    );
    expect(task.guess.said).toEqual({
      text: 'Not what the study found: the story illustration, and to a lesser extent the mind map, lowered the mental effort and the time needed.',
      map: 'Close: in the study the mind map lowered the mental effort and the time needed, to a lesser extent than the story illustration.',
      story:
        'Your guess matches the study: the story illustration lowered the mental effort and the time needed, and the mind map did so to a lesser extent.',
    });
    expect(task.guess.shown).toBe(
      'The study’s answer: the story illustration, and to a lesser extent the mind map.',
    );
    // A view's line only describes the view, so the visitor may look at each before guessing.
    expect(task.guess.outcomesAfter).toBe(false);
    expect(task.guess.counts).toBeUndefined();
    expect(task.prompt).toBe('You are the teacher. Pick a view to see it, then check your guess.');
    for (const line of [...Object.values(task.guess.said), task.guess.shown])
      expect(line).not.toMatch(/most|fastest|best|plain text did not/i);
  });

  it('asks the visitor to sort the staff room’s made-up examples into the paper’s three kinds (Dec 11, 2026)', () => {
    const item = scene('context');
    const task = item.task;
    if (task.kind !== 'sort') throw new Error('the staff-room scene is a sort scene');
    // The kinds are the paper's three categories, in facts.md §5.5's order; nothing else.
    expect(FACTS_LINE).toContain('three categories of context (time, activity, location)');
    expect(task.kinds).toEqual([
      { value: 'time', label: 'Time' },
      { value: 'activity', label: 'Activity' },
      { value: 'location', label: 'Location' },
    ]);
    // The examples the scene had for each kind, now to sort; the rows name no kind and share one
    // glyph, so neither gives the answer away.
    expect(item.panel.entries.map((entry) => [entry.name, entry.sample])).toEqual([
      ['The week of the first frost', 'time'],
      ['A weekend soccer game', 'activity'],
      ['The river on the way to school', 'location'],
    ]);
    expect(new Set(item.panel.entries.map((entry) => entry.glyph))).toEqual(new Set(['card']));
    for (const entry of item.panel.entries)
      expect(`${entry.name} ${entry.why}`, entry.name).not.toMatch(/\b(time|activity|location)\b/i);
    expect(task.prompt).toBe('Sort each example into the kind of context it draws on.');
    expect(task.tally).toBe('You sorted {n} of {total} into the kind it was written for.');
    // The drawing lights the bubble of every kind the visitor sorts an example into.
    expect(item.alt).toContain(
      'the bubbles of the kinds the examples are sorted into are highlighted',
    );
    expect(task.written).toBe('Written for:');
    expect(item.locked).toBe('Sort the three examples to see what the focus groups found.');
    expect(item.note).toContain('the examples in this scene are made up for illustration');
  });

  it('shows PRIS in two settings: the in-person Kinect pilot, then the Zoom study (D75)', () => {
    const pilot = scene('pris');
    const study = scene('zoom');
    // Side by side on the teacher page, the pilot first.
    const teachers = sketch.TEACHER_SCENES;
    expect(teachers.indexOf('zoom')).toBe(teachers.indexOf('pris') + 1);
    expect(pilot.label).toBe('Classroom, Kinect pilot');
    expect(study.label).toBe('Zoom class, laptop');
    expect(pilot.steps[0]!.line).toMatch(/^First, PRIS in person: /);
    expect(study.steps[0]!.line).toMatch(/^Later, after an in-person pilot, PRIS on Zoom: /);
    // The pilot carries no paper, no study and no numbers; the study and its 8 participants
    // belong to the Zoom scene only.
    expect(pilot.paper).toBeUndefined();
    expect(words('pris').replace(/\b2022\b/g, '')).not.toMatch(
      /notecards|usability|cognitive load|participants|\d/i,
    );
    expect(pilot.summary.checkedBy).toBe('A pilot test, before COVID stopped the experiment');
    expect(study.paper).toBe('hcii-2022-information-retrieval');
    expect(study.results[0]).toEqual({
      big: '8',
      text: 'participants each taught as the teacher in simulated online classes on Zoom, and four researchers played the students.',
    });
    expect(study.summary.checkedBy).toContain('8 participants');
    // "Within-subjects" is the design facts.md §5.10 gives the HCII 2022 study.
    expect(study.summary.checkedBy).toMatch(/^A within-subjects study /);
    expect(FACTS_LINE).toMatch(
      /Exploring Information Retrieval for Personalized Teaching Support\. HCII 2022 \(Late Breaking Posters\) \| Within-subjects; condition order and topics counterbalanced \| 8 participants teaching simulated online classes \|/,
    );
    // The Zoom study used the laptop's microphone and no Kinect.
    expect(words('zoom')).not.toMatch(/Kinect|position/i);
    expect(study.summary.data).toBe('The teacher’s speech, from the laptop’s microphone');
    // Both scenes offer the same three things to say, so they read as one system in two settings.
    const say = (item: sketch.Scene) =>
      item.task.kind === 'choose' ? item.task.options.map((option) => option.label) : [];
    expect(say(study)).toEqual(say(pilot));
    // Jimmy's sentence about the pilot is the source in facts.md, in his words.
    expect(FACTS).toContain(
      '我们当时做完线下的也进行了pilot test,但是covid来了，就没继续跑实验了-但是我依然认为kinect的这个场景适合加在网页上，和pris后来的zoom场景互相补充',
    );
  });

  it('draws the Zoom scene: the laptop’s microphone, the class in tiles, the students each pick matches', () => {
    const study = scene('zoom');
    const drawing = DRAWINGS.zoom;
    expect(drawing.anchors.mic).toBeDefined();
    expect(study.steps.find((step) => step.flyFrom)!.flyFrom).toBe('mic');
    // Each pick marks, in line and in color, the tiles of as many students as its outcome names
    // (the picture in the speech bubble is on the left, off the laptop).
    if (study.task.kind !== 'choose') throw new Error('the Zoom scene is a choose scene');
    const subpaths = (d: string) => d.match(/M[^M]+/g) ?? [];
    const center = (d: string) => {
      const numbers = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
      const xs = numbers.filter((_, index) => index % 2 === 0);
      const ys = numbers.filter((_, index) => index % 2 === 1);
      return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    };
    // The four video tiles: region 0's thin shape made of four closed rectangles.
    const tiles = drawing.regions[0]!.shapes.filter((shape) => shape.stroke === 'thin')
      .map((shape) => subpaths(shape.d))
      .filter((paths) => paths.length === 4 && paths.every((p) => /^M[\d .L]+Z\s*$/.test(p)))
      .flat()
      .map((p) => {
        const numbers = (p.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
        const xs = numbers.filter((_, index) => index % 2 === 0);
        const ys = numbers.filter((_, index) => index % 2 === 1);
        return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const;
      });
    expect(tiles).toHaveLength(4);
    const tileOf = (p: string) => {
      const [x, y] = center(p) as [number, number];
      return tiles.findIndex(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
    };
    for (const option of study.task.options) {
      const marked = (kind: 'stroke' | 'fill') =>
        [
          ...new Set(
            drawing.regions
              .flatMap((region) => region.shapes)
              .filter((shape) => shape.part === `pick-${option.value}` && shape[kind])
              .flatMap((shape) => subpaths(shape.d))
              .filter((p) => center(p)[0]! >= 400)
              .map(tileOf),
          ),
        ].sort();
      const named = /\btwo students\b/.test(option.outcome) ? 2 : 1;
      expect(marked('stroke'), option.value).not.toContain(-1);
      expect(marked('stroke'), option.value).toHaveLength(named);
      expect(marked('fill'), option.value).toEqual(marked('stroke'));
    }
  });

  it('has the Kinect follow the teacher, in its words and its drawing (Jimmy, Nov 25, 2026)', () => {
    const pris = scene('pris');
    // Everything the scene says about position is the teacher's.
    const position = pris.panel.entries.find((entry) => entry.name === 'Position')!;
    expect(position.why).toBe('where the teacher stands in the classroom, from the Kinect');
    expect(pris.summary.data).toBe(
      'The teacher’s speech and position in the classroom, from a Kinect',
    );
    expect(pris.alt).toContain('follows where the teacher stands, marked by a ring on the floor');
    for (const text of strings(pris))
      expect(text, text).not.toMatch(
        /students?[’']s? (position|places?)|where (the )?students (stand|sit)/i,
      );
    // The drawing marks where the teacher stands: a closed ring on the floor, centered under the
    // teacher, drawn with the Kinect (the step that names it).
    const kinectStep = pris.steps.find((step) => step.line.startsWith('A Kinect sensor'))!;
    const region = DRAWINGS.pris.regions[kinectStep.draw!]!;
    const [teacherX] = DRAWINGS.pris.anchors.teacher!;
    const rings = region.shapes.filter((shape) => {
      if (!shape.stroke || shape.part || !shape.d.endsWith('Z')) return false;
      const numbers = (shape.d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
      const xs = numbers.filter((_, index) => index % 2 === 0);
      const ys = numbers.filter((_, index) => index % 2 === 1);
      const centerX = (Math.min(...xs) + Math.max(...xs)) / 2;
      return Math.abs(centerX - teacherX) <= 20 && Math.min(...ys) >= 365;
    });
    expect(rings).toHaveLength(1);
  });
});

describe('publications and links in the learners-and-teachers section', () => {
  const publications = parseYaml(
    readFileSync(join(ROOT, 'src', 'content', 'publications.yaml'), 'utf8'),
  ) as Array<{ id: string; type: string; verify?: boolean; firstAuthor: boolean }>;
  const listed = (id: string) =>
    publications.find((pub) => pub.id === id && pub.type !== 'in-preparation' && !pub.verify);

  it('lists the papers in the order of the outline, all of them published and listed', () => {
    expect([...page.TEACHER_PUBLICATIONS]).toEqual([
      'icalt-2023-context-for-contextualizing',
      'hcii-2022-information-retrieval',
      'icalt-2021-visual-efficiency',
    ]);
    expect([...page.BREADTH_PUBLICATIONS]).toEqual([
      'chi-2020-self-avatars',
      'hcomp-2020-explanation-types',
      'interact-2023-everyday-inspired-movies',
      'icids-2019-emotional-priming',
    ]);
    for (const id of [...page.TEACHER_PUBLICATIONS, ...page.BREADTH_PUBLICATIONS]) {
      expect(listed(id), id).toBeDefined();
    }
    // "three of them as a co-author"
    expect(page.BREADTH_PUBLICATIONS.filter((id) => !listed(id)!.firstAuthor)).toHaveLength(3);
  });

  it('links only to pages and citations that exist', () => {
    expect(LINKS.length).toBeGreaterThan(5);
    for (const link of LINKS) {
      const [path, anchor] = link.split('#') as [string, string | undefined];
      const research = /^\/research\/([a-z0-9-]+)\/$/.exec(path);
      const build = /^\/builds\/([a-z0-9-]+)\/$/.exec(path);
      if (research) {
        const base = join(ROOT, 'src', 'content', 'themes', research[1]!);
        expect(existsSync(`${base}.md`) || existsSync(`${base}.mdx`), link).toBe(true);
      } else if (build) {
        expect(existsSync(join(ROOT, 'src', 'content', 'builds', `${build[1]}.md`)), link).toBe(
          true,
        );
      } else {
        expect(path, link).toBe('/publications/');
        expect(listed(anchor!), link).toBeDefined();
      }
    }
  });

  it('is a section of the research overview, with no tab of its own', () => {
    // D111: six tabs; the CV is a button beside them (CV_LINK).
    expect(NAV.map((item) => item.href)).toEqual([
      '/research/',
      '/builds/',
      '/publications/',
      '/teaching/',
      '/blog/',
      '/about/',
    ]);
    expect(CV_LINK).toEqual({ href: '/cv/', label: 'CV' });
    // D90, D111: the blog's tab, "Writing", holds the daily notes too, and is current on /notes/.
    expect(NAV.find((item) => item.href === '/blog/')).toEqual({
      href: '/blog/',
      label: 'Writing',
      also: ['/notes/'],
    });
    expect(existsSync(join(ROOT, 'src', 'pages', 'learners-and-teachers.astro'))).toBe(false);
    const home = readFileSync(join(ROOT, 'src', 'pages', 'index.astro'), 'utf8');
    // D111: the compact intro strip, then the scenes (all eleven, switching in place), the
    // featured builds, Research and Recent. The studies moved to the research overview (D109).
    const order = [
      'class="intro"',
      'id="scenes-heading"',
      'id="featured-heading"',
      'id="research-heading"',
      'id="recent-heading"',
    ].map((marker) => home.indexOf(marker));
    expect(order.every((at) => at > -1)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(home).not.toContain('<WordCloud');
    expect(home).not.toContain('<LearnersTeachers');
    const research = readFileSync(join(ROOT, 'src', 'pages', 'research', 'index.astro'), 'utf8');
    // D111: the research map and the keyword index (the word cloud's words) come first, and the
    // studies follow Experiments.
    expect(research).not.toContain('<WordCloud');
    expect(research.indexOf('<ResearchMap />')).toBeGreaterThan(-1);
    expect(research.indexOf('<KeywordIndex />')).toBeGreaterThan(
      research.indexOf('<ResearchMap />'),
    );
    expect(research.indexOf('<KeywordIndex />')).toBeLessThan(
      research.indexOf('id="research-experiments"'),
    );
    expect(research.indexOf('<LearnersTeachers />')).toBeGreaterThan(
      research.indexOf('id="research-experiments"'),
    );
    expect(research.indexOf('<LearnersTeachers />')).toBeLessThan(
      research.indexOf('id="how-to-read"'),
    );
    // All eleven scenes have a page of their own, under the title; the studies keep the lede.
    const scenes = readFileSync(join(ROOT, 'src', 'pages', 'scenes.astro'), 'utf8');
    expect(scenes).toContain('<SketchScenes');
    expect(scenes).toContain('{TITLE}');
    expect(existsSync(join(ROOT, 'src', 'components', 'SceneSection.astro'))).toBe(false);
    const part = readFileSync(join(ROOT, 'src', 'components', 'LearnersTeachers.astro'), 'utf8');
    expect(part).not.toContain('SketchScenes');
    expect(part).toContain('{STUDIES_TITLE}');
    expect(page.STUDIES_TITLE).toBe('Modeling learners and teachers');
    expect(part.indexOf('{LEDE}')).toBeGreaterThan(-1);
    expect(part.indexOf('{LEDE}')).toBeLessThan(
      part.indexOf('<Figure title="Observe, model, check"'),
    );
    expect(part).toContain('id="learners-and-teachers"');
  });

  it('ships the scenes without React, and with no new dependency', () => {
    // React's client runtime alone is larger than the page's JavaScript budget (D68).
    const scenes = readFileSync(join(ROOT, 'src', 'components', 'SketchScenes.astro'), 'utf8');
    // Only the markup counts: the component's comments explain why there is no island.
    const markup = scenes.slice(scenes.indexOf('---', 3));
    expect(markup).not.toMatch(/client:(load|idle|visible|only|media)/);
    // The script imports nothing but its own timings.
    const script = readFileSync(join(ROOT, 'src', 'scripts', 'sketch-scenes.ts'), 'utf8');
    expect([...script.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1])).toEqual([
      './sketch-timing.ts',
    ]);
    const manifest = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
      dependencies: Record<string, string>;
    };
    expect(Object.keys(manifest.dependencies).sort()).toEqual([
      '@astrojs/mdx',
      '@astrojs/react',
      '@astrojs/rss',
      '@astrojs/sitemap',
      '@fontsource-variable/inter',
      '@fontsource-variable/source-serif-4',
      '@fontsource/ibm-plex-mono',
      'astro',
      'fast-xml-parser',
      // /ask's search (D113), bundled into that page's own script; the scenes never import it.
      'minisearch',
      'react',
      'react-dom',
    ]);
  });
});
