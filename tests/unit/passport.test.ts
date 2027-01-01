// The project passport (D111) at the top of every build page, built by src/lib/passport.ts from
// the build's front matter: the question, my role, the years, the status and the build it is part
// of, then the evidence row, Paper · Demo · Code · Video · Notes, and the hardest bug (D29).
// Every word of its rows comes from content/facts.md (CLAUDE.md content rule 1), every link leads
// to something on the site, and the /try/ hub and the home page call each build what its page
// calls it (one source for a build's name).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'astro/zod';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { FEATURED } from '../../src/data/home.ts';
import { TRY_CARDS } from '../../src/data/try.ts';
import { buildSchema, publicationSchema } from '../../src/content/schemas.ts';
import {
  BUILD_ANCHORS,
  EVIDENCE,
  EVIDENCE_LABELS,
  buildPassport,
  type EvidenceKind,
  type PassportSources,
} from '../../src/lib/passport.ts';
import { isListedPublication } from '../../src/lib/visibility.ts';
import { inFacts, numbersIn } from './facts-numbers.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');
const CONTENT = join(ROOT, 'src', 'content');

const FACTS = read('content', 'facts.md');
/** facts.md on one line: emphasis and code marks out, spaces collapsed, quotes straight. */
const FACTS_LINE = FACTS.replace(/[*`]/g, '')
  .replace(/\s+/g, ' ')
  .replace(/[‘’]/g, "'")
  .replace(/[“”]/g, '"');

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
/** The builds that have a page. */
const BUILDS = ALL_BUILDS.filter((build) => !build.data.draft);
const byId = (id: string) => BUILDS.find((build) => build.id === id)!;

const PUBLICATIONS = z
  .array(publicationSchema)
  .parse(parseYaml(read('src', 'content', 'publications.yaml')));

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
const NOTE_DATES = readdirSync(join(CONTENT, 'notes'))
  .filter((name) => /^\d{4}-\d{2}-\d{2}\.yaml$/.test(name))
  .map((name) => name.replace(/\.yaml$/, ''));

const SOURCES: PassportSources = {
  publications: PUBLICATIONS.filter(isListedPublication),
  posts: POSTS,
  noteDates: NOTE_DATES,
  builds: BUILDS,
};
const PASSPORTS = BUILDS.map((build) => ({ build, passport: buildPassport(build, SOURCES) }));

/** What each build's evidence row links, as the front matter has it today (D111). */
const LINKED: Record<string, EvidenceKind[]> = {
  // A page since Dec 18, 2026 (D118): the video and the Dec 8 post.
  'local-ai-video-pipeline': ['video', 'notes'],
  'cs-udt': ['paper', 'demo'],
  locivision: ['demo', 'code'],
  'fengshui-hci': ['demo'],
  'lucky-purple-adventure': ['demo'],
  // D119: the game, played on the page, and its repository.
  'sweet-hop': ['demo', 'code'],
  // D120: the comparison on GitHub Pages and its repository.
  'which-baseline': ['demo', 'code'],
  'interest-extraction-pipeline': ['paper'],
  'gaze-log-platform': ['paper'],
  'academic-revision-checklist': ['code'],
  'puppet-system': ['paper', 'video'],
  'ar-smart-glasses': ['paper', 'video'],
  'cte-activity-recognition': [],
  'xprize-avatar-robot': ['video'],
  'robot-imitation-thesis': [],
  'baby-thermometer': [],
  'engagement-dashboards': [],
};

/**
 * Where each question, role and status shown in a passport comes from: words of content/facts.md
 * (on one line, quotes straight), each of which must still be there.
 */
const FROM_FACTS: Record<string, string[]> = {
  // §5.1: "Study 2 asks how accurately an LLM reads those interests from ..."
  'How accurately does an LLM read students’ interests from their browsing history and social media posts?':
    [
      "Study 2 asks how accurately an LLM reads those interests from students' browsing history and social media posts",
    ],
  // §6 "Videos (D85)": the title of [1]'s video.
  'What happens when a storyteller returns to their own recording?': [
    'Hands as Narrators: what happens when a storyteller returns to their own recording?',
  ],
  // §6 [12]: the paper's title, asked as a question.
  'Is meaningful context anchoring necessary in AR smart-glasses interaction for everyday learning?':
    [
      'Investigating the Necessity of Meaningful Context Anchoring in Augmented Reality Smart Glasses Interaction for Everyday Learning',
    ],
  // §5.4: the NSF project's title, asked as a question.
  'How can digital enactment be a bridge to expressive writing?': [
    'To Enact, To Tell, To Write: A Bridge to Expressive Writing through Digital Enactment',
  ],
  // §5.8: the problem Jimmy named for LociVision's scene (Dec 1, 2026).
  'How do you find something you know you have at home?': [
    'on the problem of knowing you have something at home and not finding it',
  ],
  // §5.3, "Who built what" (D123).
  'Led the work on the design framework, the three-channel rule and the browser simulation': [
    'Jimmy\'s role, as the build page words it: "Led the work on the design framework, the three-channel rule and the browser simulation"',
  ],
  // §7, the XPRIZE row.
  'On-site leader of four-person Team Limitless': ['On-site leader of four-person Team Limitless'],
  // §9.
  'Founder and team lead, Galaxy Studio': ['Founder & team lead, Galaxy Studio'],
  // §7, the row of the engagement dashboards.
  'Intern at The Teaching Lab': ['Engagement dashboards — The Teaching Lab (internship) | 2022'],
  // §7, LociVision (D102), for both of its pages (D104).
  'System built; no user study yet': [
    'Status: system built; evaluation not started',
    'the site says "no user study yet" instead of "evaluation not started"',
  ],
  // §7, "Sweet Hop" (D119, D122): the passport's three lines, as the block words them.
  'Could a dad build an offline, ad-free game for his daughter with AI tools, and ship it to her phone and the web?':
    [
      'Question: "Could a dad build an offline, ad-free game for his daughter with AI tools, and ship it to her phone and the web?"',
    ],
  'Designed and built it, with AI-assisted coding, 3D-model, image and music tools': [
    'Role: "Designed and built it, with AI-assisted coding, 3D-model, image and music tools"',
  ],
  'Version 3.0 since Dec 31, 2026, for Android and the web': [
    'Status: "Version 3.0 since Dec 31, 2026, for Android and the web"',
  ],
  // §7, "Which baseline?" (D120): the passport's three lines, as the block words them.
  'Did Florida’s fourth-grade reading rate fall?': [
    'Question, the README\'s first line: "Did Florida\'s fourth-grade reading rate fall?"',
  ],
  'Built it independently, with AI assistance, from public data only': [
    'Role: "Built it independently, with AI assistance, from public data only"',
  ],
  'Public since Dec 19, 2026; its model evaluation set is written but not yet run': [
    'Status: "Public since Dec 19, 2026; its model evaluation set is written but not yet run"',
  ],
  // §7, the checklist's row.
  'Open source; v1.0.0 published Oct 29, 2026': [
    'Academic revision checklist (open source,',
    'v1.0.0 published Oct 29, 2026',
  ],
};

/** The rows whose words must come from facts.md. */
const FACT_ROWS = new Set(['question', 'role', 'status']);

describe('the project passport on every build page (D111)', () => {
  it('has every build page, each with its years and the five evidence items in order', () => {
    expect(Object.keys(LINKED).sort()).toEqual(BUILDS.map((build) => build.id).sort());
    for (const { build, passport } of PASSPORTS) {
      expect(
        passport.evidence.map((item) => item.kind),
        build.id,
      ).toEqual([...EVIDENCE]);
      expect(
        passport.evidence.map((item) => item.label),
        build.id,
      ).toEqual(['Paper', 'Demo', 'Code', 'Video', 'Notes']);
      const years = passport.rows.filter((row) => row.key === 'years');
      if (build.data.when)
        expect(years, build.id).toEqual([
          expect.objectContaining({ label: 'Years', text: build.data.when }),
        ]);
      else expect(years, build.id).toEqual([]);
      // The rows keep one order on every page.
      const order = ['question', 'role', 'years', 'status', 'partOf'];
      const keys = passport.rows.map((row) => row.key);
      expect(keys, build.id).toEqual(order.filter((key) => (keys as string[]).includes(key)));
    }
    // Only the hidden draft has no page, and so no passport.
    expect(ALL_BUILDS.filter((build) => build.data.draft).map((build) => build.id)).toEqual([
      'iot-curiosity-detector',
    ]);
  });

  it('links an evidence item only where something is behind it, and says so otherwise', () => {
    for (const { build, passport } of PASSPORTS) {
      const linked = passport.evidence.filter((item) => item.href).map((item) => item.kind);
      expect(linked, build.id).toEqual(LINKED[build.id]);
      const href = (kind: EvidenceKind) =>
        passport.evidence.find((item) => item.kind === kind)?.href;
      const { papers, live, code, video, links } = build.data;
      // A paper: its citation on /publications/, which carries the paper's id as its anchor.
      expect(href('paper'), build.id).toBe(papers[0] ? `/publications/#${papers[0]}` : undefined);
      // The demo and the code: the page's own buttons, with the sentence on what each opens; a
      // demo or a repository listed among the links otherwise.
      if (live) expect(href('demo'), build.id).toBe(`#${BUILD_ANCHORS.demo}`);
      else if (href('demo')) {
        expect(links.map((link) => link.href)).toContain(href('demo'));
        // A page of this site: built from src/pages/, or served whole from public/.
        const path = href('demo')!.replace(/^\/|\/$/g, '');
        expect(
          [
            join(ROOT, 'src', 'pages', path, 'index.astro'),
            join(ROOT, 'public', path, 'index.html'),
          ].some((file) => existsSync(file)),
          href('demo'),
        ).toBe(true);
      }
      if (code) expect(href('code'), build.id).toBe(`#${BUILD_ANCHORS.code}`);
      else if (href('code')) expect(href('code')).toMatch(/^https:\/\/github\.com\/JimmyRaoUF\//);
      if (video) expect(href('video'), build.id).toBe(`#${BUILD_ANCHORS.video}`);
    }
    // The page has the anchors the items lead to, and an item without evidence says so in text.
    const page = read('src', 'pages', 'builds', '[slug].astro');
    for (const anchor of ['demo', 'code', 'video', 'clips'] as const)
      expect(page, anchor).toContain(`BUILD_ANCHORS.${anchor}`);
    const component = read('src', 'components', 'ProjectPassport.astro');
    expect(component).toContain(`<span class="visually-hidden">{' (none)'}</span>`);
    expect(component).toMatch(/\.passport__item--off \{\s*border: 1px dashed/);
    expect(component).toMatch(/\.passport__item--on \{\s*border: 1px solid/);
    expect(EVIDENCE_LABELS).toEqual({
      paper: 'Paper',
      demo: 'Demo',
      code: 'Code',
      video: 'Video',
      notes: 'Notes',
    });
  });

  it('names only papers, notes and builds that are on the site', () => {
    const listed = new Set(PUBLICATIONS.filter(isListedPublication).map((pub) => pub.id));
    for (const build of BUILDS) {
      for (const id of build.data.papers) expect(listed.has(id), `${build.id} → ${id}`).toBe(true);
      for (const ref of build.data.notes)
        expect(NOTE_DATES.includes(ref) || POSTS.includes(ref), `${build.id} → ${ref}`).toBe(true);
      if (build.data.partOf) {
        expect(build.data.partOf, build.id).not.toBe(build.id);
        expect(
          BUILDS.map((other) => other.id),
          build.id,
        ).toContain(build.data.partOf);
      }
    }
    // D104: the spatial reading is the one build split from another, LociVision.
    expect(BUILDS.filter((build) => build.data.partOf).map((build) => build.id)).toEqual([
      'fengshui-hci',
    ]);
    const spatial = PASSPORTS.find(({ build }) => build.id === 'fengshui-hci')!.passport;
    expect(spatial.rows.find((row) => row.key === 'partOf')).toEqual({
      key: 'partOf',
      label: 'Part of',
      text: 'LociVision',
      href: '/builds/locivision/',
    });
    // The papers facts.md ties to a build (§5.1, §5.3, §5.4, §6 "Videos (D85)", §7).
    expect(
      Object.fromEntries(
        BUILDS.filter((build) => build.data.papers.length).map((b) => [b.id, b.data.papers]),
      ),
    ).toEqual({
      'cs-udt': ['dtrue-2026-csudt-framework'],
      'interest-extraction-pipeline': ['icalt-2026-interest-extraction'],
      'gaze-log-platform': ['icids-2026-hands-as-narrators'],
      'puppet-system': ['hcii-2021-puppet-system'],
      'ar-smart-glasses': ['ieeevr-2020-ar-smart-glasses'],
    });
  });

  it('takes its question, role and status from facts.md, and every number in them', () => {
    const shown = new Set<string>();
    for (const { build, passport } of PASSPORTS)
      for (const row of passport.rows.filter((item) => FACT_ROWS.has(item.key))) {
        shown.add(row.text);
        expect(FROM_FACTS[row.text], `${build.id}: "${row.text}" has no source`).toBeDefined();
        for (const number of numbersIn(row.text, { digits: true }))
          expect(inFacts(number, FACTS), `"${number}" in "${row.text}"`).toBe(true);
      }
    for (const [text, phrases] of Object.entries(FROM_FACTS)) {
      expect(shown.has(text), `"${text}" is no longer shown`).toBe(true);
      for (const phrase of phrases) expect(FACTS_LINE, text).toContain(phrase);
    }
  });

  it('shows the datasheet’s Role and Status once, and the hardest bug once, in the passport', () => {
    for (const { build, passport } of PASSPORTS) {
      const { datasheet, hardestBug } = build.data;
      const moved = datasheet.filter((row) => ['Role', 'Status'].includes(row.label));
      expect(passport.datasheet, build.id).toEqual(datasheet.filter((row) => !moved.includes(row)));
      for (const row of moved)
        expect(
          passport.rows.find((item) => item.label === (row.label === 'Role' ? 'My role' : 'Status'))
            ?.text,
          build.id,
        ).toBe(row.value);
      expect(passport.hardestBug, build.id).toBe(hardestBug);
      // Every page keeps a datasheet below the passport.
      expect(passport.datasheet.length, build.id).toBeGreaterThan(0);
    }
    // The page shows the years and the hardest bug in the passport only.
    const page = read('src', 'pages', 'builds', '[slug].astro');
    expect(page).not.toContain('hardestBug');
    expect(page).not.toMatch(/\{when &&/);
    expect(page).toContain('passport.datasheet.map(');
    expect(read('src', 'components', 'ProjectPassport.astro')).toContain('Hardest bug & fix');
  });

  it('says it plainly', () => {
    for (const { build, passport } of PASSPORTS)
      for (const text of [...passport.rows.map((row) => row.text), passport.hardestBug ?? '']) {
        expect(text, build.id).not.toMatch(/TODO|VERIFY|DRAFT/);
        expect(text, build.id).not.toMatch(/passionate|cutting-edge|leverage|innovative/i);
        expect(text, build.id).not.toContain('—');
      }
  });

  it('stops the build on a paper or a parent build that is not on the site', () => {
    const build = { ...byId('puppet-system') };
    expect(() =>
      buildPassport({ ...build, data: { ...build.data, papers: ['no-such-paper'] } }, SOURCES),
    ).toThrow(/no-such-paper/);
    expect(() =>
      buildPassport({ ...build, data: { ...build.data, partOf: 'puppet-system' } }, SOURCES),
    ).toThrow(/partOf/);
    // A note missing from the site (the end-to-end build's synthetic notes) is shown as none.
    const passport = buildPassport(
      { ...build, data: { ...build.data, notes: ['2000-01-01'] } },
      SOURCES,
    );
    expect(passport.evidence.find((item) => item.kind === 'notes')?.href).toBeUndefined();
    expect(
      buildPassport(
        { ...build, data: { ...build.data, notes: [NOTE_DATES[0]!] } },
        SOURCES,
      ).evidence.find((item) => item.kind === 'notes')?.href,
    ).toBe(`/notes/#${NOTE_DATES[0]}`);
    expect(
      buildPassport(
        { ...build, data: { ...build.data, notes: [POSTS[0]!] } },
        SOURCES,
      ).evidence.find((item) => item.kind === 'notes')?.href,
    ).toBe(`/blog/${POSTS[0]}/`);
  });
});

describe('one name for each build on /try/ and the home page (D111: no drift)', () => {
  /** The halves of a build's title around its colon: "Feng Shui × HCI", "Spatial Reading". */
  const names = (title: string) => title.split(/:\s+/).map((part) => part.toLowerCase());
  it('titles each demo on /try/ as its build page does', () => {
    for (const card of TRY_CARDS) {
      const page = /^\/builds\/([a-z0-9-]+)\/$/.exec(card.built)?.[1];
      if (!page) continue;
      if ('build' in card.tryIt) expect(card.tryIt.build, card.id).toBe(page);
      const { title } = byId(page).data;
      expect(card.title, card.id).toBe(title);
    }
  });

  it('names each featured build on the home page by its build page’s title', () => {
    for (const card of FEATURED)
      for (const part of card.parts) {
        const { title } = byId(part).data;
        expect(
          names(title).some((name) => card.title.toLowerCase().includes(name)),
          `${card.id}: "${card.title}" does not name ${title}`,
        ).toBe(true);
      }
  });

  it('takes a featured card’s sentence from its build’s summary, unless written for the card', () => {
    // LociVision's card speaks for two builds, CS-UDT's says how a flood event is confirmed, and
    // Sweet Hop's tells in two sentences why it was built twice (D122): sentences written for the
    // home page (D109). Any other card opens its build's summary.
    const OWN_WORDS = ['locivision', 'cs-udt', 'sweet-hop'];
    for (const card of FEATURED) {
      const { summary } = byId(card.parts[0]!).data;
      expect(summary.startsWith(card.text), card.id).toBe(!OWN_WORDS.includes(card.id));
    }
  });
});
