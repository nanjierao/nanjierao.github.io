// The home page's "How AI learns about people and places" section (D66, D68) and its sketch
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
import { NAV } from '../../src/data/site.ts';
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
      [
        /77 initial participants, 32 retained after data-quality screening/,
        dissertation!.who,
        /77 initial participants in the records study, 32 after data-quality screening/,
      ],
      [
        /Browsing history had higher precision: 69\.8% confirmed vs\. 56\.3% for posts/,
        icalt!.found,
        /69\.8% of the interests found in browsing history and 56\.3% of those found in posts/,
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
        /Of 1,130 units in its explanations, 505 \(44\.7%\) were inferred/,
      ],
      [
        /Study 1 \(asking\).*two coders; on 25 double-coded transcripts they agreed on 90\.7% of 700 code-by-transcript decisions; code-level Cohen's κ = \.51/,
        coding,
        /^in the asking study, two coders agreed on 90\.7% of decisions on 25 double-coded transcripts \(Cohen’s κ = \.51\)$/,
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

  it('has the title, the subtitle, the five home scenes Jimmy set, and the four teacher scenes', () => {
    expect(page.TITLE).toBe('How AI learns about people and places');
    expect(sketch.SKETCH_SUBTITLE).toBe(
      'Each scene shows where the data comes from, what the system builds from it, and who checks it.',
    );
    expect(sketch.SCENES.map((item) => item.id)).toEqual([
      'tracker',
      'dorm',
      'dining',
      'puppet',
      'city',
      'views',
      'pris',
      'zoom',
      'context',
    ]);
    // All nine scenes are on the home page, the teacher scenes in a group of their own (D76,
    // Jimmy's decision of Nov 25, 2026, which accepts the home page's heavier load).
    expect(sketch.SCENE_GROUPS).toEqual([
      { label: 'Learners', scenes: ['tracker', 'dorm', 'dining'] },
      { label: 'Hands', scenes: ['puppet'] },
      { label: 'City', scenes: ['city'] },
      { label: 'Teachers', scenes: ['views', 'pris', 'zoom', 'context'] },
    ]);
    expect(sketch.SCENE_GROUPS.flatMap((group) => group.scenes)).toEqual(
      sketch.SCENES.map((item) => item.id),
    );
    // The teacher support page lists the teacher scenes and links each to the home page.
    expect(sketch.TEACHER_SCENES).toEqual(['views', 'pris', 'zoom', 'context']);
    expect(sketch.TEACHER_SCENES_NOTE).toMatch(/on the home page/);
    const theme = readFileSync(
      join(ROOT, 'src', 'content', 'themes', 'teacher-support.md'),
      'utf8',
    );
    expect(theme).toMatch(/^scenes: teachers$/m);
    expect(sketch.CONTROLS.pick).toBe('Pick a scene');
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
        /Browsing history had higher precision: 69\.8% confirmed vs\. 56\.3% for posts/,
        results('dorm'),
        /^69\.8% of the interests extracted from browsing history were confirmed/,
      ],
      [
        /69\.8% confirmed vs\. 56\.3% for posts/,
        results('dining'),
        /^56\.3% of the interests extracted from posts were confirmed, a smaller share than from browsing history/,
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
        /^10\.8 hours into a 30-hour simulated replay modeled on Hurricane Irma, three channels first coincided in one cell \(with simulated phone barometers\)\./,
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
      'In the live demo at DTRUE 2026, a server sent each report and post to an LLM (Claude) to parse into a hazard event, with keyword rules as a fallback. The copy on this site has no server and uses keyword rules only.';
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
      'In the live demo at DTRUE 2026, a server sent each report and post to an LLM (Claude) to parse into a hazard event, with keyword rules as a fallback.',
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
      'toggle',
      'choose',
      'choose',
      'choose',
      'choose',
    ]);
    // A pick: a few options with their own outcomes, one of them the sample. The values name
    // parts of the drawing and lines of the page, so they are single lowercase words.
    for (const item of sketch.SCENES) {
      const { task } = item;
      if (task.kind !== 'choose') continue;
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
    for (const id of ['dorm', 'dining'] as const)
      for (const entry of scene(id).panel.entries)
        expect(entry.sample, `${id}: ${entry.name}`).toMatch(/^(yes|no)$/);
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
      city: 'dtrue-2026-csudt-framework',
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
      // The home page's word cloud, which names no recognition for the teacher papers.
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
      'IEEE ICALT 2021 (a Best Short Paper nomination), HCI International 2022 and IEEE ICALT 2023.',
    );
    expect(answers.honors).toContain('a Best Short Paper nomination at IEEE ICALT 2021,');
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

  it('is a section of the home page, with no tab of its own', () => {
    expect(NAV.map((item) => item.href)).toEqual([
      '/research/',
      '/publications/',
      '/builds/',
      '/teaching/',
      '/cv/',
      '/blog/',
      '/about/',
    ]);
    expect(existsSync(join(ROOT, 'src', 'pages', 'learners-and-teachers.astro'))).toBe(false);
    const home = readFileSync(join(ROOT, 'src', 'pages', 'index.astro'), 'utf8');
    // D79: the intro strip, the scenes, the word cloud, then the studies and Research.
    expect(home.indexOf('<SceneSection />')).toBeGreaterThan(home.indexOf('class="intro"'));
    expect(home.indexOf('<SceneSection />')).toBeLessThan(home.indexOf('<WordCloud />'));
    expect(home.indexOf('<WordCloud />')).toBeLessThan(home.indexOf('<LearnersTeachers />'));
    expect(home.indexOf('<LearnersTeachers />')).toBeLessThan(
      home.indexOf('id="research-heading"'),
    );
    // The scenes have a section of their own, under the title; the studies keep the lede.
    const scenes = readFileSync(join(ROOT, 'src', 'components', 'SceneSection.astro'), 'utf8');
    expect(scenes).toContain('<SketchScenes');
    expect(scenes).toContain('{TITLE}');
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
      'd3-cloud',
      'fast-xml-parser',
      'react',
      'react-dom',
    ]);
  });
});
