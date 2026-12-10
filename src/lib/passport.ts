// The project passport (D110): a short card near the top of every build page, under its title,
// summary and buttons. It says what the build was for (as a question), my role, its years, its
// status and the build it is part of, then a fixed row of evidence, Paper · Demo · Code · Video
// · Notes: a link where something is behind an item, muted (and saying so in text) where nothing
// is. A pure function of the build's front matter and the site's lists, so the unit tests
// (tests/unit/passport.test.ts) check exactly what the page shows, and that each word of it is in
// content/facts.md (CLAUDE.md content rule 1).
import { clipsFor } from '../data/clips.ts';

/** The evidence row, always these five, in this order. */
export const EVIDENCE = ['paper', 'demo', 'code', 'video', 'notes'] as const;
export type EvidenceKind = (typeof EVIDENCE)[number];

export const EVIDENCE_LABELS: Readonly<Record<EvidenceKind, string>> = {
  paper: 'Paper',
  demo: 'Demo',
  code: 'Code',
  video: 'Video',
  notes: 'Notes',
};

/**
 * Datasheet rows the passport shows in their place. The datasheet keeps the detail; these lines
 * are not repeated under the passport.
 */
export const PASSPORT_DATASHEET_LABELS = { role: 'Role', status: 'Status' } as const;

/**
 * The build page's own anchors (src/pages/builds/[slug].astro). The demo and the code are the
 * page's buttons, each with a sentence on what it opens, so their evidence items lead to them:
 * an address such as the LociVision Worker's stays linked once on its page (D93, D101).
 */
export const BUILD_ANCHORS = {
  demo: 'build-try-it',
  code: 'build-code',
  video: 'video-heading',
  clips: 'clips-heading',
} as const;

export interface DatasheetRow {
  label: string;
  value: string;
}

/** The parts of a build's front matter (src/content/schemas.ts) the passport reads. */
export interface PassportBuild {
  id: string;
  data: {
    title: string;
    when?: string | undefined;
    datasheet: readonly DatasheetRow[];
    question?: string | undefined;
    papers: readonly string[];
    notes: readonly string[];
    partOf?: string | undefined;
    hardestBug?: string | undefined;
    video?: object | undefined;
    live?: { href: string } | undefined;
    code?: { href: string } | undefined;
    links: ReadonlyArray<{ label: string; href: string }>;
  };
}

/** What the site has for the passport to link to. */
export interface PassportSources {
  /** Publications listed on /publications/, where each citation carries its id as an anchor. */
  publications: ReadonlyArray<{ id: string }>;
  /** Blog posts on the site, by folder name (/blog/<name>/). */
  posts: readonly string[];
  /** Daily notes on the site, by date (/notes/#<date>). */
  noteDates: readonly string[];
  /** Builds with a page (drafts left out). */
  builds: ReadonlyArray<{ id: string; data: { title: string } }>;
}

export type PassportRowKey = 'question' | 'role' | 'years' | 'status' | 'partOf';

export interface PassportRow {
  key: PassportRowKey;
  label: string;
  text: string;
  /** A row that names another page links it (Part of). */
  href?: string | undefined;
}

export interface EvidenceItem {
  kind: EvidenceKind;
  label: string;
  /** Where it is; none when the build has nothing of this kind. */
  href?: string | undefined;
}

export interface Passport {
  rows: PassportRow[];
  /** Always the five of EVIDENCE, in order. */
  evidence: EvidenceItem[];
  /** D29: the "Hardest bug & fix", only where facts.md §7 gives one. */
  hardestBug?: string | undefined;
  /** The datasheet without the rows the passport shows. */
  datasheet: DatasheetRow[];
}

const ROW_LABELS: Readonly<Record<PassportRowKey, string>> = {
  question: 'Question',
  role: 'My role',
  years: 'Years',
  status: 'Status',
  partOf: 'Part of',
};

/** Where a note reference leads: a day on /notes/, or a post on /blog/. */
export function noteHref(ref: string, sources: PassportSources): string | undefined {
  if (sources.noteDates.includes(ref)) return `/notes/#${ref}`;
  if (sources.posts.includes(ref)) return `/blog/${ref}/`;
  return undefined;
}

export function buildPassport(build: PassportBuild, sources: PassportSources): Passport {
  const { data } = build;
  const moved = Object.values(PASSPORT_DATASHEET_LABELS) as string[];
  const datasheetRow = (label: string) => data.datasheet.find((row) => row.label === label)?.value;

  // A reference to a paper or a build that is not on the site is a mistake in the front matter:
  // the build stops rather than showing a muted item that should be a link. (A note may be
  // missing from a build made with the synthetic notes or posts of the end-to-end tests, so an
  // unknown note is shown as none; the unit tests check that every one exists.)
  for (const id of data.papers)
    if (!sources.publications.some((pub) => pub.id === id))
      throw new Error(`${build.id}: papers names ${id}, which /publications/ does not list`);
  const parent = data.partOf
    ? sources.builds.find((other) => other.id === data.partOf && other.id !== build.id)
    : undefined;
  if (data.partOf && !parent)
    throw new Error(`${build.id}: partOf names ${data.partOf}, which has no build page`);

  const rows: PassportRow[] = [];
  const add = (key: PassportRowKey, text: string | undefined, href?: string) => {
    if (text) rows.push({ key, label: ROW_LABELS[key], text, ...(href ? { href } : {}) });
  };
  add('question', data.question);
  add('role', datasheetRow(PASSPORT_DATASHEET_LABELS.role));
  add('years', data.when);
  add('status', datasheetRow(PASSPORT_DATASHEET_LABELS.status));
  if (parent) add('partOf', parent.data.title, `/builds/${parent.id}/`);

  const firstPaper = data.papers[0];
  const demoLink = data.links.find((link) => link.href.startsWith('/demos/'));
  const codeLink = data.links.find((link) => /^https:\/\/github\.com\//.test(link.href));
  const note = data.notes
    .map((ref) => noteHref(ref, sources))
    .find((href): href is string => Boolean(href));
  const hrefs: Record<EvidenceKind, string | undefined> = {
    paper: firstPaper ? `/publications/#${firstPaper}` : undefined,
    demo: data.live ? `#${BUILD_ANCHORS.demo}` : demoLink?.href,
    code: data.code ? `#${BUILD_ANCHORS.code}` : codeLink?.href,
    video: data.video
      ? `#${BUILD_ANCHORS.video}`
      : clipsFor(build.id)
        ? `#${BUILD_ANCHORS.clips}`
        : undefined,
    notes: note,
  };

  return {
    rows,
    evidence: EVIDENCE.map((kind) => ({
      kind,
      label: EVIDENCE_LABELS[kind],
      ...(hrefs[kind] ? { href: hrefs[kind] } : {}),
    })),
    ...(data.hardestBug ? { hardestBug: data.hardestBug } : {}),
    datasheet: data.datasheet.filter((row) => !moved.includes(row.label)),
  };
}
