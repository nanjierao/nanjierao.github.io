// The build timeline on /builds/ (D112, brief 08 of docs/REDESIGN_WAVES_2_3.md): every build in
// facts.md §7 on a 2012 → 2026 axis, in one lane for each area it involved (D61's six areas,
// named as the matrix names them), under three eras. Beside it, the Project × Domain matrix is
// the "Table" view. Everything here is a pure function of the builds collection, the blog's post
// folders and the two page-less builds below, so tests/unit/build-timeline.test.ts checks every
// year against facts.md §7's When column and every lane against the build's `areas`.
import { BUILD_AREAS, BUILD_AREA_LABELS } from '../content/schemas.ts';

export type BuildArea = (typeof BUILD_AREAS)[number];

export const TIMELINE_FIRST = 2012;
export const TIMELINE_LAST = 2026;
/** Every year on the axis, oldest first. */
export const TIMELINE_YEARS: readonly number[] = Array.from(
  { length: TIMELINE_LAST - TIMELINE_FIRST + 1 },
  (_, i) => TIMELINE_FIRST + i,
);

export interface Era {
  id: string;
  /** The plan's words (brief 08). */
  label: string;
  /** First and last year, both inclusive. */
  from: number;
  to: number;
}

/**
 * The plan's three eras, each from its first build's year to its last's. The session's call
 * (D112): no dated build falls in 2017 or in 2023–2025, so those years belong to no era and the
 * figure leaves them as gaps, rather than stretching an era over years with nothing in them.
 * The unit tests hold each era to the builds inside it.
 */
export const ERAS: readonly Era[] = [
  { id: 'hardware', label: 'Hardware & robots', from: 2012, to: 2016 },
  { id: 'sensing', label: 'Sensing & study platforms', from: 2018, to: 2022 },
  { id: 'llm', label: 'LLM & evaluation systems', from: 2026, to: 2026 },
];

/** An era's years as text: "2012–2016", or one year. */
export function eraYears(era: Era): string {
  return era.from === era.to ? String(era.from) : `${era.from}–${era.to}`;
}

/**
 * Builds whose year facts.md §7 does not confirm: a TODO in its When column. They go in the
 * "Undated" column, never at a guessed year. The gaze platform's `when`, "ICIDS 2026 study",
 * names the study it was built for; §7 adds "(`TODO` build year)".
 * TODO(jimmy): the build years of these two. (The AR glasses apps and the interest-extraction
 * pipeline are placed at the years §7 gives them, IEEE VR 2020 and ICALT 2026, their papers'
 * years; say if the builds were made in another year.)
 */
export const UNDATED_BUILDS: ReadonlySet<string> = new Set([
  'cte-activity-recognition',
  'gaze-log-platform',
]);

/** A build facts.md §7 lists that has no build page on the site. */
export interface PagelessBuild {
  id: string;
  /** facts.md §7's name for it: its Build cell, without the parenthesis. */
  title: string;
  /** facts.md §7's When, as given. */
  when: string;
  /** Its lanes, from what §7 says it used (the reason is `why`). */
  areas: readonly BuildArea[];
  why: string;
  /** A blog post about it on this site, by folder name: the mark links it. */
  post?: string;
  /** Its build page, while that is a draft: once the page is published, this entry gives way. */
  page?: string;
  /** Where it sorts among builds of the same years (the collection's `order`, between two). */
  order: number;
}

/**
 * facts.md §7 rows without a build page, each with a year in §7. Their lanes are the session's
 * reading of what §7 says they used (D112).
 */
export const PAGELESS_BUILDS: readonly PagelessBuild[] = [
  {
    id: 'local-ai-video-pipeline',
    title: 'Self-healing local AI video pipeline and native macOS power tool',
    when: 'Dec 2026',
    areas: ['ai'],
    why: 'AI and LLMs: a whiteboard-video pipeline on local AI models, a zero-shot clone of his voice checked by Faster-Whisper forced alignment. The macOS power tool is software on the iMac (ioreg, caffeinate, pmset, osascript), not hardware he built, and no study is named.',
    post: '2026-12-08-imac-blackout',
    // A build page since Dec 18, 2026 (D118): this entry gives way to it.
    page: 'local-ai-video-pipeline',
    // First among the builds, as facts.md §7 lists it.
    order: 0.5,
  },
  {
    id: 'tracker-toolbox',
    title: 'IoT Curiosity Detector for Connected Learning: the Tracker Toolbox',
    when: '2020–22',
    areas: ['sensing', 'web'],
    why: 'Sensing and tracking: it logs clicks, scrolls, searches and WebGazer.js gaze and maps them to page content. Web and dashboards: a Chrome extension. §7 names no study, no AI and no hardware.',
    page: 'iot-curiosity-detector',
    // Between the thermometer (14) and the engagement dashboards (16), as facts.md §7 lists it.
    order: 14.5,
  },
];

/** The parts of a build's front matter (src/content/schemas.ts) the timeline reads. */
export interface TimelineBuild {
  id: string;
  data: {
    title: string;
    when?: string | undefined;
    order: number;
    areas: readonly BuildArea[];
  };
}

export interface YearSpan {
  from: number;
  to: number;
}

export interface TimelineEntry {
  id: string;
  title: string;
  /** As facts.md §7 gives it, shown beside the name; none for an undated build. */
  when?: string | undefined;
  /** Its years on the axis, both inclusive; none for an undated build. */
  span?: YearSpan | undefined;
  /** In the order of BUILD_AREAS. */
  areas: BuildArea[];
  /** Its build page, a blog post about it, or nothing. */
  href?: string | undefined;
  kind: 'build' | 'post' | 'none';
  order: number;
}

/**
 * The years a When names: "2018–21" → 2018 to 2021, "Sept 2021" or "IEEE VR 2020" → that year.
 * None when it names no year, or more than one without a range.
 */
export function parseYears(when: string): YearSpan | undefined {
  const range = /\b(\d{4})\s*[–-]\s*(\d{4}|\d{2})\b/.exec(when);
  if (range) {
    const from = Number(range[1]);
    const tail = range[2]!;
    const to = tail.length === 2 ? Math.floor(from / 100) * 100 + Number(tail) : Number(tail);
    return { from, to };
  }
  const years = [...new Set([...when.matchAll(/\b(\d{4})\b/g)].map((match) => Number(match[1])))];
  return years.length === 1 ? { from: years[0]!, to: years[0]! } : undefined;
}

/** A span as the axis shows it: "2018–2021", or one year. */
export function spanText(span: YearSpan): string {
  return span.from === span.to ? String(span.from) : `${span.from}–${span.to}`;
}

/**
 * The timeline's entries: the builds with a page, then the page-less builds of facts.md §7.
 * `posts` are the blog's post folders on this build of the site: a page-less build links its
 * post only when the site has it.
 */
export function timelineEntries(
  builds: readonly TimelineBuild[],
  posts: readonly string[],
): TimelineEntry[] {
  const fromBuilds = builds.map((build): TimelineEntry => {
    const { when } = build.data;
    const undated = UNDATED_BUILDS.has(build.id) || !when;
    const span = undated ? undefined : parseYears(when);
    if (!undated && !span) throw new Error(`${build.id}: no year in its when, "${when}"`);
    return {
      id: build.id,
      title: build.data.title,
      when: undated ? undefined : when,
      span,
      areas: BUILD_AREAS.filter((area) => build.data.areas.includes(area)),
      href: `/builds/${build.id}/`,
      kind: 'build',
      order: build.data.order,
    };
  });
  const pageless = PAGELESS_BUILDS.filter(
    (extra) => !extra.page || !builds.some((build) => build.id === extra.page),
  ).map((extra): TimelineEntry => {
    const post = extra.post && posts.includes(extra.post) ? extra.post : undefined;
    return {
      id: extra.id,
      title: extra.title,
      when: extra.when,
      span: parseYears(extra.when),
      areas: BUILD_AREAS.filter((area) => extra.areas.includes(area)),
      href: post ? `/blog/${post}/` : undefined,
      kind: post ? 'post' : 'none',
      order: extra.order,
    };
  });
  return [...fromBuilds, ...pageless].sort((a, b) => a.order - b.order);
}

/** The era a dated entry falls in (every one falls in exactly one; the unit tests check). */
export function eraOf(span: YearSpan): Era | undefined {
  return ERAS.find((era) => span.from >= era.from && span.to <= era.to);
}

// ── The chart (wide screens) ───────────────────────────────────────────────
// The marks' area is a grid of 16 columns: the 15 years, then "Undated". Grid lines are 1-based:
// a year's column runs from line (year − 2011) to the next; "Undated" from line 16 to 17.

export const UNDATED_LINE = TIMELINE_YEARS.length + 1;

/** A year's first grid line in the marks' area. */
export function yearLine(year: number): number {
  return year - TIMELINE_FIRST + 1;
}

export interface ChartMark {
  entry: TimelineEntry;
  /** Its row in the lane, from 1. */
  row: number;
  /**
   * Where its label goes: beside the mark on the side with more room (the label never crosses
   * another mark, since each row holds one dated mark), or in the "Undated" column.
   */
  side: 'left' | 'right' | 'undated';
  /** The grid lines it spans in the marks' area: the mark and its label. */
  start: number;
  end: number;
  /** Inside that span, from line 1: the mark's lines and the label's. */
  mark: [number, number];
  label: [number, number];
}

export interface Lane {
  area: BuildArea;
  label: string;
  rows: number;
  marks: ChartMark[];
}

function placeDated(entry: TimelineEntry & { span: YearSpan }, row: number): ChartMark {
  const { from, to } = entry.span;
  const first = yearLine(from);
  const after = yearLine(to) + 1;
  const roomLeft = from - TIMELINE_FIRST;
  const roomRight = TIMELINE_LAST - to;
  if (roomRight > roomLeft) {
    const width = after - first;
    return {
      entry,
      row,
      side: 'right',
      start: first,
      end: UNDATED_LINE,
      mark: [1, width + 1],
      label: [width + 1, UNDATED_LINE - first + 1],
    };
  }
  return {
    entry,
    row,
    side: 'left',
    start: 1,
    end: after,
    mark: [first, after],
    label: [1, first],
  };
}

/**
 * The six lanes, in the matrix's order. In a lane, each row holds one dated mark, oldest first
 * (builds of the same years in the collection's order); undated marks sit in the lane's last
 * rows, in the "Undated" column, so reading order and visual order agree.
 */
export function chartLanes(entries: readonly TimelineEntry[]): Lane[] {
  const byTime = (a: TimelineEntry, b: TimelineEntry) =>
    a.span!.from - b.span!.from || a.span!.to - b.span!.to || a.order - b.order;
  return BUILD_AREAS.map((area): Lane => {
    const inLane = entries.filter((entry) => entry.areas.includes(area));
    const dated = inLane
      .filter((entry): entry is TimelineEntry & { span: YearSpan } => entry.span !== undefined)
      .sort(byTime);
    const undated = inLane.filter((entry) => !entry.span).sort((a, b) => a.order - b.order);
    const rows = Math.max(dated.length, undated.length);
    const marks = [
      ...dated.map((entry, i) => placeDated(entry, i + 1)),
      ...undated.map((entry, i): ChartMark => ({
        entry,
        row: rows - undated.length + i + 1,
        side: 'undated',
        start: UNDATED_LINE,
        end: UNDATED_LINE + 1,
        mark: [1, 2],
        label: [1, 2],
      })),
    ];
    return { area, label: BUILD_AREA_LABELS[area], rows, marks };
  });
}

// ── The list (phones and narrow columns) ───────────────────────────────────

export interface ListGroup {
  /** An era, or the undated builds. */
  id: string;
  label: string;
  /** The era's years, as text; none for the undated group. */
  years?: string | undefined;
  entries: TimelineEntry[];
}

/**
 * Newest first, 2026 → 2012: by last year, then by first year (the later start first), then in
 * the collection's order; grouped by era, newest era first, and the undated builds last.
 */
export function listGroups(entries: readonly TimelineEntry[]): ListGroup[] {
  const dated = entries
    .filter((entry) => entry.span)
    .sort((a, b) => b.span!.to - a.span!.to || b.span!.from - a.span!.from || a.order - b.order);
  const groups: ListGroup[] = [...ERAS].reverse().map((era) => ({
    id: era.id,
    label: era.label,
    years: eraYears(era),
    entries: dated.filter((entry) => eraOf(entry.span!) === era),
  }));
  const undated = entries.filter((entry) => !entry.span).sort((a, b) => a.order - b.order);
  if (undated.length > 0) groups.push({ id: 'undated', label: 'Undated', entries: undated });
  return groups.filter((group) => group.entries.length > 0);
}
