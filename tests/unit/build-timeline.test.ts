// The build timeline on /builds/ (D112, brief 08; src/data/build-timeline.ts): every build of
// content/facts.md §7 on the 2012 → 2026 axis at the years §7's When column gives it, undated
// exactly where that column has a TODO, in a lane for each area its `areas` names (D61), and
// under three eras that hold the builds' own years. The phone's list runs newest first.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'astro/zod';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { BUILD_AREAS, BUILD_AREA_LABELS, buildSchema } from '../../src/content/schemas.ts';
import {
  ERAS,
  PAGELESS_BUILDS,
  TIMELINE_FIRST,
  TIMELINE_LAST,
  TIMELINE_YEARS,
  UNDATED_BUILDS,
  UNDATED_LINE,
  chartLanes,
  eraOf,
  listGroups,
  parseYears,
  timelineEntries,
  yearLine,
  type TimelineEntry,
} from '../../src/data/build-timeline.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');
const CONTENT = join(ROOT, 'src', 'content');
const FACTS = read('content', 'facts.md');
const PLAN = read('docs', 'REDESIGN_WAVES_2_3.md');

function frontMatter(path: string): unknown {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(path, 'utf8'));
  if (!match) throw new Error(`No front matter in ${path}`);
  return parseYaml(match[1]!);
}

const ALL_BUILDS = readdirSync(join(CONTENT, 'builds'))
  .filter((name) => /\.mdx?$/.test(name))
  .map((name) => ({
    id: name.replace(/\.mdx?$/, ''),
    data: buildSchema(() => z.string()).parse(frontMatter(join(CONTENT, 'builds', name))),
  }));
/** The builds with a page, in the order /builds/ lists them (src/lib/content.ts getBuilds). */
const BUILDS = ALL_BUILDS.filter((build) => !build.data.draft).sort(
  (a, b) => a.data.order - b.data.order,
);

const BLOG = join(CONTENT, 'blog');
const POSTS = readdirSync(BLOG, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .filter((entry) => {
    const file = ['index.md', 'index.mdx']
      .map((name) => join(BLOG, entry.name, name))
      .find((path) => existsSync(path));
    return file && !(frontMatter(file) as { draft?: boolean }).draft;
  })
  .map((entry) => entry.name);

const ENTRIES = timelineEntries(BUILDS, POSTS);
const byId = (id: string) => ENTRIES.find((entry) => entry.id === id)!;

/** facts.md §7's table: each row's Build and When cells, backticks out. */
const SECTION_7 = FACTS.slice(FACTS.indexOf('## 7. Builds'), FACTS.indexOf('## 8. Teaching'));
const FACTS_ROWS = SECTION_7.split('\n')
  .filter((line) => line.startsWith('| ') && !line.startsWith('| Build |'))
  .map((line) => {
    const cells = line.split(' | ').map((cell) => cell.replace(/^\|\s*/, '').replace(/`/g, ''));
    return { build: cells[0]!, when: cells[1]!, row: line };
  });

/** Which §7 row each timeline entry is (the start of its Build cell). */
const ROW_OF: Record<string, string> = {
  'local-ai-video-pipeline': 'Self-healing local AI video pipeline and native macOS power tool',
  'cs-udt': 'CS-UDT flood digital twin',
  locivision: 'LociVision (',
  'fengshui-hci': 'Feng Shui × HCI: Spatial Reading',
  'lucky-purple-adventure': "Lucky's Purple Adventure",
  'sweet-hop': 'Sweet Hop: a 3D clay bakery contraption game',
  'which-baseline': 'Which baseline? A Florida FAST reading audit',
  'interest-extraction-pipeline': 'LLM interest-extraction pipeline',
  'gaze-log-platform': 'Gaze + interaction-log study platform',
  'academic-revision-checklist': 'Academic revision checklist',
  'puppet-system': 'Unity puppet storytelling system',
  'ar-smart-glasses': 'AR smart-glasses apps',
  'cte-activity-recognition': 'CTE activity recognition for bench electronics',
  'xprize-avatar-robot': 'Humanoid telepresence robot — ANA Avatar XPRIZE',
  'robot-imitation-thesis': 'Humanoid robot behavior imitation',
  'baby-thermometer': 'Wearable baby thermometer (Galaxy Studio)',
  'tracker-toolbox': 'IoT Curiosity Detector for Connected Learning: the Tracker Toolbox',
  'engagement-dashboards': 'Engagement dashboards — The Teaching Lab (internship)',
};
const factsRow = (id: string) => {
  const rows = FACTS_ROWS.filter((row) => row.build.startsWith(ROW_OF[id]!));
  expect(rows, id).toHaveLength(1);
  return rows[0]!;
};

/**
 * The years, written out once more by hand from facts.md §7's When column, so that a parsing
 * mistake cannot agree with itself.
 */
const YEARS: Record<string, [number, number] | 'undated'> = {
  'local-ai-video-pipeline': [2026, 2026], // Dec 2026
  'cs-udt': [2026, 2026], // 2026
  locivision: [2026, 2026], // 2026
  'fengshui-hci': [2026, 2026], // 2026
  'lucky-purple-adventure': [2026, 2026], // Dec 2, 2026
  'sweet-hop': [2026, 2026], // Dec 2026
  'which-baseline': [2026, 2026], // Dec 2026
  'interest-extraction-pipeline': [2026, 2026], // ICALT 2026 study
  'gaze-log-platform': 'undated', // ICIDS 2026 study (TODO build year)
  'academic-revision-checklist': [2026, 2026], // Oct 2026 (v1.0.0 published Oct 29, 2026)
  'puppet-system': [2018, 2021], // 2018–21
  'ar-smart-glasses': [2020, 2020], // IEEE VR 2020
  'cte-activity-recognition': 'undated', // TODO
  'xprize-avatar-robot': [2021, 2021], // Sept 2021
  'robot-imitation-thesis': [2016, 2016], // 2016
  'baby-thermometer': [2012, 2016], // 2012–16
  'tracker-toolbox': [2020, 2022], // 2020–22
  'engagement-dashboards': [2022, 2022], // 2022
};

describe('the timeline holds every build of facts.md §7, once', () => {
  it('maps each §7 row to one entry and each entry to one row', () => {
    expect(FACTS_ROWS).toHaveLength(18);
    expect(ENTRIES.map((entry) => entry.id).sort()).toEqual(Object.keys(ROW_OF).sort());
    for (const row of FACTS_ROWS) {
      const ids = Object.keys(ROW_OF).filter((id) => row.build.startsWith(ROW_OF[id]!));
      expect(ids, row.build).toHaveLength(1);
    }
  });

  it('shows every build with a page, by its page’s title, linking its page', () => {
    for (const build of BUILDS) {
      const entry = byId(build.id);
      expect(entry.title).toBe(build.data.title);
      expect(entry.href).toBe(`/builds/${build.id}/`);
      expect(entry.kind).toBe('build');
    }
  });

  it('names a page-less build as §7 does, and links it only to what the site has', () => {
    for (const extra of PAGELESS_BUILDS) {
      const row = factsRow(extra.id);
      expect(row.build.startsWith(extra.title), extra.id).toBe(true);
      expect(row.when).toBe(extra.when);
      expect(byId(extra.id).title).toBe(extra.title);
    }
    // The video pipeline has a build page since Dec 18, 2026 (D118): its entry gives way to the
    // page, which links the Dec 8, 2026 post that §7 names and the blog has.
    const video = byId('local-ai-video-pipeline');
    expect(factsRow('local-ai-video-pipeline').row).toContain('/blog/2026-12-08-imac-blackout/');
    expect(POSTS).toContain('2026-12-08-imac-blackout');
    expect(video.href).toBe('/builds/local-ai-video-pipeline/');
    expect(video.kind).toBe('build');
    expect(PAGELESS_BUILDS.find((extra) => extra.id === 'local-ai-video-pipeline')!.page).toBe(
      'local-ai-video-pipeline',
    );
    // Without the page, the entry links the post again, and without the post, nothing.
    const others = BUILDS.filter((build) => build.id !== 'local-ai-video-pipeline');
    const pageless = timelineEntries(others, POSTS).find((entry) => entry.id === video.id)!;
    expect(pageless.href).toBe('/blog/2026-12-08-imac-blackout/');
    expect(pageless.kind).toBe('post');
    const offline = timelineEntries(others, []).find((entry) => entry.id === video.id)!;
    expect(offline.href).toBeUndefined();
    expect(offline.kind).toBe('none');
    // The Tracker Toolbox's page is a draft: no link; once the page is out, the page takes over.
    const tracker = byId('tracker-toolbox');
    expect(tracker.href).toBeUndefined();
    expect(ALL_BUILDS.find((build) => build.id === 'iot-curiosity-detector')?.data.draft).toBe(
      true,
    );
    const published = ALL_BUILDS.filter((build) => build.id === 'iot-curiosity-detector').map(
      (build) => ({ ...build, data: { ...build.data, when: '2020–22' } }),
    );
    const withPage = timelineEntries([...BUILDS, ...published], POSTS);
    expect(withPage.some((entry) => entry.id === 'tracker-toolbox')).toBe(false);
    expect(withPage.some((entry) => entry.id === 'iot-curiosity-detector')).toBe(true);
  });
});

describe('years come from facts.md §7’s When column', () => {
  it('places each build at the years §7 gives it, written as §7 writes them', () => {
    for (const entry of ENTRIES) {
      const { when } = factsRow(entry.id);
      const expected = YEARS[entry.id]!;
      if (expected === 'undated') {
        expect(entry.span, entry.id).toBeUndefined();
        expect(entry.when, entry.id).toBeUndefined();
        continue;
      }
      expect(entry.span, entry.id).toEqual({ from: expected[0], to: expected[1] });
      expect(parseYears(when), entry.id).toEqual(entry.span);
      // The text beside the name is §7's When, without a note in parentheses after it.
      expect(when.replace(/\s*\(.*\)$/, ''), entry.id).toBe(entry.when);
    }
  });

  it('agrees with the collection’s `when`, which the build page shows', () => {
    for (const build of BUILDS) {
      const entry = byId(build.id);
      if (entry.span) expect(entry.when, build.id).toBe(build.data.when);
    }
  });

  it('leaves undated exactly the builds whose When has a TODO, and guesses no year', () => {
    const todo = FACTS_ROWS.filter((row) => /TODO/.test(row.when)).map((row) =>
      Object.keys(ROW_OF).find((id) => row.build.startsWith(ROW_OF[id]!)),
    );
    expect(todo.sort()).toEqual(['cte-activity-recognition', 'gaze-log-platform']);
    expect([...UNDATED_BUILDS].sort()).toEqual(todo);
    expect(
      ENTRIES.filter((entry) => !entry.span)
        .map((entry) => entry.id)
        .sort(),
    ).toEqual(todo);
  });

  it('reads the years of a When', () => {
    expect(parseYears('2012–16')).toEqual({ from: 2012, to: 2016 });
    expect(parseYears('2018–21')).toEqual({ from: 2018, to: 2021 });
    expect(parseYears('2020–22')).toEqual({ from: 2020, to: 2022 });
    expect(parseYears('Sept 2021')).toEqual({ from: 2021, to: 2021 });
    expect(parseYears('Dec 2, 2026')).toEqual({ from: 2026, to: 2026 });
    expect(parseYears('IEEE VR 2020')).toEqual({ from: 2020, to: 2020 });
    expect(parseYears('Oct 2026 (v1.0.0 published Oct 29, 2026)')).toEqual({
      from: 2026,
      to: 2026,
    });
    expect(parseYears('TODO')).toBeUndefined();
    expect(parseYears('2016 and 2018')).toBeUndefined();
  });

  it('runs the axis from the first build’s year to the last’s', () => {
    const spans = ENTRIES.flatMap((entry) => (entry.span ? [entry.span] : []));
    expect(TIMELINE_FIRST).toBe(Math.min(...spans.map((span) => span.from)));
    expect(TIMELINE_LAST).toBe(Math.max(...spans.map((span) => span.to)));
    expect([TIMELINE_FIRST, TIMELINE_LAST]).toEqual([2012, 2026]);
    expect(TIMELINE_YEARS).toHaveLength(15);
  });
});

describe('lanes follow each build’s areas (D61)', () => {
  it('gives a build with a page exactly the areas its front matter lists', () => {
    for (const build of BUILDS) {
      const entry = byId(build.id);
      expect(entry.areas, build.id).toEqual(
        BUILD_AREAS.filter((area) => build.data.areas.includes(area)),
      );
      expect(entry.areas.length, build.id).toBeGreaterThan(0);
    }
  });

  it('gives a page-less build the lanes of what §7 says it used', () => {
    expect(byId('local-ai-video-pipeline').areas).toEqual(['ai']);
    expect(byId('tracker-toolbox').areas).toEqual(['sensing', 'web']);
    const video = factsRow('local-ai-video-pipeline').row;
    for (const word of ['local AI video pipeline', 'Faster-Whisper', 'zero-shot clone'])
      expect(video).toContain(word);
    const tracker = factsRow('tracker-toolbox').row;
    for (const word of ['Chrome extension', 'WebGazer.js gaze', 'logs clicks, scrolls, searches'])
      expect(tracker).toContain(word);
    for (const extra of PAGELESS_BUILDS) expect(extra.why.length).toBeGreaterThan(40);
  });

  it('draws six lanes, named as the matrix names them, each build once in each of its lanes', () => {
    const lanes = chartLanes(ENTRIES);
    expect(lanes.map((lane) => lane.area)).toEqual([...BUILD_AREAS]);
    expect(lanes.map((lane) => lane.label)).toEqual([
      'AI and LLMs',
      'Sensing and tracking',
      '3D, XR and robots',
      'Hardware',
      'Web and dashboards',
      'User study',
    ]);
    for (const lane of lanes) {
      expect(lane.label).toBe(BUILD_AREA_LABELS[lane.area]);
      const ids = lane.marks.map((mark) => mark.entry.id);
      expect(new Set(ids).size, lane.area).toBe(ids.length);
      expect(ids.sort(), lane.area).toEqual(
        ENTRIES.filter((entry) => entry.areas.includes(lane.area))
          .map((entry) => entry.id)
          .sort(),
      );
    }
  });
});

describe('the chart’s geometry', () => {
  const lanes = chartLanes(ENTRIES);

  it('puts one dated mark per row, its mark on its years, its label beside it', () => {
    for (const lane of lanes) {
      for (let row = 1; row <= lane.rows; row++) {
        const marks = lane.marks.filter((mark) => mark.row === row);
        expect(
          marks.filter((mark) => mark.side !== 'undated').length,
          `${lane.area} ${row}`,
        ).toBeLessThanOrEqual(1);
        expect(
          marks.filter((mark) => mark.side === 'undated').length,
          `${lane.area} ${row}`,
        ).toBeLessThanOrEqual(1);
      }
      for (const mark of lane.marks) {
        const { span } = mark.entry;
        if (!span) {
          expect([mark.start, mark.end]).toEqual([UNDATED_LINE, UNDATED_LINE + 1]);
          continue;
        }
        // The mark's own lines, back in the marks' area, are its years.
        expect(mark.start + mark.mark[0] - 1, mark.entry.id).toBe(yearLine(span.from));
        expect(mark.start + mark.mark[1] - 1, mark.entry.id).toBe(yearLine(span.to) + 1);
        // The label has at least one year's room, inside the axis, on the side with more.
        expect(mark.label[1] - mark.label[0], mark.entry.id).toBeGreaterThanOrEqual(1);
        expect(mark.start).toBeGreaterThanOrEqual(1);
        expect(mark.end).toBeLessThanOrEqual(UNDATED_LINE);
        const left = span.from - TIMELINE_FIRST;
        const right = TIMELINE_LAST - span.to;
        expect(mark.side, mark.entry.id).toBe(right > left ? 'right' : 'left');
      }
    }
  });

  it('lists a lane’s dated marks oldest first, its undated marks in its last rows', () => {
    for (const lane of lanes) {
      const dated = lane.marks.filter((mark) => mark.entry.span);
      dated.forEach((mark, i) => expect(mark.row).toBe(i + 1));
      for (const [a, b] of dated.slice(1).map((mark, i) => [dated[i]!, mark] as const))
        expect(a.entry.span!.from).toBeLessThanOrEqual(b.entry.span!.from);
      const undated = lane.marks.filter((mark) => !mark.entry.span);
      if (undated.length > 0) expect(undated.at(-1)!.row).toBe(lane.rows);
    }
  });
});

describe('the eras (the plan’s words, the builds’ years)', () => {
  it('uses the plan’s three era names, in order', () => {
    expect(ERAS.map((era) => era.label)).toEqual([
      'Hardware & robots',
      'Sensing & study platforms',
      'LLM & evaluation systems',
    ]);
    expect(PLAN).toContain(
      '**`Hardware & robots` -> `Sensing & study platforms` -> `LLM & evaluation systems`**',
    );
  });

  it('puts every dated build in exactly one era, and starts and ends each era with its builds', () => {
    const dated = ENTRIES.filter((entry): entry is TimelineEntry & { span: object } =>
      Boolean(entry.span),
    );
    for (const entry of dated) {
      const eras = ERAS.filter((era) => entry.span!.from >= era.from && entry.span!.to <= era.to);
      expect(eras, entry.id).toHaveLength(1);
      expect(eraOf(entry.span!)).toBe(eras[0]);
    }
    for (const era of ERAS) {
      const inside = dated.filter((entry) => eraOf(entry.span!) === era);
      expect(inside.length, era.id).toBeGreaterThan(0);
      expect(era.from, era.id).toBe(Math.min(...inside.map((entry) => entry.span!.from)));
      expect(era.to, era.id).toBe(Math.max(...inside.map((entry) => entry.span!.to)));
    }
    for (const [a, b] of ERAS.slice(1).map((era, i) => [ERAS[i]!, era] as const))
      expect(a.to).toBeLessThan(b.from);
    // The session's call (D112), pinned: the gaps 2017 and 2023–2025 hold no dated build.
    expect(ERAS.map((era) => [era.from, era.to])).toEqual([
      [2012, 2016],
      [2018, 2022],
      [2026, 2026],
    ]);
  });
});

describe('the list (phones): 2026 → 2012, newest first', () => {
  it('runs newest first, by era, with the undated builds last, each build once', () => {
    const groups = listGroups(ENTRIES);
    expect(groups.map((group) => group.label)).toEqual([
      'LLM & evaluation systems',
      'Sensing & study platforms',
      'Hardware & robots',
      'Undated',
    ]);
    const flat = groups.flatMap((group) => group.entries);
    expect(flat.map((entry) => entry.id).sort()).toEqual(ENTRIES.map((entry) => entry.id).sort());
    const dated = flat.filter((entry) => entry.span);
    for (const [a, b] of dated.slice(1).map((entry, i) => [dated[i]!, entry] as const)) {
      expect(a.span!.to, `${a.id} before ${b.id}`).toBeGreaterThanOrEqual(b.span!.to);
      if (a.span!.to === b.span!.to)
        expect(a.span!.from, `${a.id} before ${b.id}`).toBeGreaterThanOrEqual(b.span!.from);
    }
    expect(groups.at(-1)!.entries.map((entry) => entry.id)).toEqual([
      'gaze-log-platform',
      'cte-activity-recognition',
    ]);
    expect(flat[0]!.id).toBe('local-ai-video-pipeline');
    expect(dated.at(-1)!.id).toBe('baby-thermometer');
  });
});

describe('the component', () => {
  const component = read('src', 'components', 'figures', 'BuildTimeline.astro');
  const page = read('src', 'pages', 'builds', 'index.astro');

  it('draws without JavaScript of its own', () => {
    expect(component).not.toMatch(/<script/);
  });

  it('keeps the page’s script to the view toggle, small and inline', () => {
    const scripts = [...page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
    expect(scripts).toHaveLength(1);
    expect(scripts[0]![0]).toMatch(/^<script is:inline>/);
    expect(scripts[0]![1]!.length).toBeLessThan(2000);
    // It stores nothing: the choice lives in the address only.
    expect(scripts[0]![1]).not.toMatch(/localStorage|sessionStorage|cookie/);
  });
});
