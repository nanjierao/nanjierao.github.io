// Videos from Jimmy's YouTube channel on the site (D85): two papers' videos in publications.yaml,
// the puppet system's development clips, the Kinect scene's two clips and, under the Hands as
// Narrators scene, that paper's own video (D89) in src/data/clips.ts, and the IoT build's
// facade. Each is held to content/facts.md (§5.5, §6 "Videos (D85)", §7), and the videos kept
// off the site (scripts/lib/kept-off-videos.ts, by fingerprint) stay out of the repository.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { z } from 'astro/zod';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import {
  KEPT_OFF_VIDEO_FINGERPRINTS,
  isKeptOffVideo,
  videoFingerprint,
  videoIdCandidates,
} from '../../scripts/lib/kept-off-videos.ts';
import { isPublishableText, isPublishableVideoTitle } from '../../scripts/lib/privacy-rules.ts';
import {
  buildSchema,
  publicationSchema,
  videoLength,
  youtubeId,
} from '../../src/content/schemas.ts';
import { BUILD_CLIPS, SCENE_VIDEOS, clipsFor } from '../../src/data/clips.ts';
import { SCENES } from '../../src/data/sketch-scenes.ts';
import { isoDuration, isVideoId, watchUrl } from '../../src/lib/youtube.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const FACTS = readFileSync(join(ROOT, 'content', 'facts.md'), 'utf8');
/** The site writes typographic apostrophes; facts.md straight ones. */
const plain = (text: string) => text.replace(/’/g, "'");

/** The part of facts.md from `start` up to the first `end` after it. */
function between(start: string, end: string): string {
  const from = FACTS.indexOf(start);
  expect(from, start).toBeGreaterThan(-1);
  const to = FACTS.indexOf(end, from + start.length);
  expect(to, end).toBeGreaterThan(from);
  return FACTS.slice(from, to);
}

/** §5.5 on one line, since its lines wrap mid-sentence. */
const S5_5 = between('\n### 5.5 ', '\n### 5.6 ').replace(/\s+/g, ' ');
const S6_VIDEOS = between('\nVideos (D85).', '\nThe publication timeline');
const S7 = between('\n## 7. ', '\n## 8. ');
const CLIP_LINES = between('\nDevelopment clips (D85)', '\n\n')
  .split('\n')
  .filter((line) => line.startsWith('- `'));
const KEPT_OFF_TEXT = between('\nKept off the site (D85', '\n\n');
/** The two videos facts.md §7 named before D85, "Other videos from the old site". */
const OLD_SITE = [
  ...between('\nOther videos from the old site', '\n\n').matchAll(/`([A-Za-z0-9_-]{11})`/g),
].map((match) => match[1]!);

const publications = z
  .array(publicationSchema)
  .parse(parseYaml(readFileSync(join(ROOT, 'src', 'content', 'publications.yaml'), 'utf8')));
const withVideo = publications.filter((pub) => pub.video);

function build(slug: string) {
  const dir = join(ROOT, 'src', 'content', 'builds');
  const file = existsSync(join(dir, `${slug}.md`)) ? `${slug}.md` : `${slug}.mdx`;
  const text = readFileSync(join(dir, file), 'utf8');
  return buildSchema(() => z.string()).parse(parseYaml(/^---\n([\s\S]*?)\n---/.exec(text)![1]!));
}

const clips = BUILD_CLIPS['puppet-system']!.clips;
const sceneVideos = Object.values(SCENE_VIDEOS).flatMap((entry) => entry.videos);

describe('paper videos (facts.md §6 "Videos (D85)")', () => {
  it('links a video from exactly two papers, ICIDS 2026 and DTRUE 2026', () => {
    expect(withVideo.map((pub) => [pub.id, pub.factsNumber, pub.video!.id])).toEqual([
      ['icids-2026-hands-as-narrators', 1, 'RTCDxiQVwL8'],
      ['dtrue-2026-csudt-framework', 10, 'XIZID45ag-c'],
    ]);
    // The puppet and AR papers' videos stay on their build pages only.
    expect(build('puppet-system').video?.id).toBe('OX2zRUeDojg');
    expect(build('ar-smart-glasses').video?.id).toBe('9AHrOjfYdMc');
  });

  it('gives each the id, title as uploaded and length of its line in facts.md', () => {
    const lines = S6_VIDEOS.split('\n').filter((line) => /^- \[\d+\] `/.test(line));
    expect(lines).toHaveLength(withVideo.length);
    for (const pub of withVideo) {
      const { id, title, length } = pub.video!;
      const line = lines.find((text) => text.includes(`\`${id}\``));
      expect(line, id).toBeDefined();
      expect(line!.startsWith(`- [${pub.factsNumber}] \`${id}\` "${title}", ${length}. `), id).toBe(
        true,
      );
    }
    // The teaser is named there as not used, without its id (kept-off-videos.ts has it).
    expect(S6_VIDEOS).toMatch(/The 30-second IEEE VR 2020 teaser is not used\b/);
  });

  it('turns a length into an ISO 8601 duration for <time>', () => {
    expect(isoDuration('4:19')).toBe('PT4M19S');
    expect(isoDuration('0:50')).toBe('PT0M50S');
    expect(isoDuration('12:05')).toBe('PT12M5S');
    expect(isoDuration('1:02:05')).toBe('PT1H2M5S');
    for (const bad of ['4:60', '419', '', 'Short', '4:19 '])
      expect(isoDuration(bad), bad).toBeNull();
    expect(() => videoLength.parse('1:56')).not.toThrow();
    expect(() => videoLength.parse('1.56')).toThrow();
  });
});

describe('development clips on /builds/puppet-system/ (facts.md §7)', () => {
  it('lists the five clips of facts.md, in its order, with the same captions and lengths', () => {
    expect(CLIP_LINES).toHaveLength(5);
    expect(
      clips.map(({ id, caption, length }) => ({ id, caption: plain(caption), length })),
    ).toEqual(
      CLIP_LINES.map((line) => {
        const match = /^- `([^`]+)`, (\d+:\d\d)(?: \(a Short\))?: "([^"]+)"\.$/.exec(line);
        expect(match, line).not.toBeNull();
        return { id: match![1], caption: match![3], length: match![2] };
      }),
    );
    expect(clips.map((clip) => clip.id)).toEqual([
      'FoXoNwqj9wM',
      '_oHP-38q3WE',
      'EvBlIlv02aI',
      'IsHO9hOn53g',
      'aefMSev-VF4',
    ]);
  });

  it('lists them on that page only, under "Development clips", with a first-person lede', () => {
    expect(Object.keys(BUILD_CLIPS)).toEqual(['puppet-system']);
    expect(clipsFor('puppet-system')).toBe(BUILD_CLIPS['puppet-system']);
    for (const slug of ['cs-udt', 'gaze-log-platform', 'iot-curiosity-detector', 'toString'])
      expect(clipsFor(slug), slug).toBeUndefined();
    const { heading, lede } = BUILD_CLIPS['puppet-system']!;
    expect(heading).toBe('Development clips');
    expect(lede).toMatch(/\bmy YouTube channel\b/);
    expect(build('puppet-system').draft).toBe(false);
  });
});

describe('the Kinect scene’s videos (facts.md §5.5)', () => {
  it('lists two clips under the PRIS pilot, as an early in-person classroom prototype', () => {
    expect(Object.keys(SCENE_VIDEOS)).toEqual(['reuptake', 'pris']);
    const { caption, videos } = SCENE_VIDEOS.pris!;
    expect(caption).toBe('On video, an early in-person classroom prototype:');
    expect(S5_5).toContain('captioned "an early in-person classroom prototype"');
    expect(videos.map(({ id, caption: text, length }) => [id, text, length])).toEqual([
      ['VnpJglItobY', 'Dictation and keyword extraction', '0:25'],
      ['onOOgWkIIiA', 'Kinect voice direction', '1:56'],
    ]);
    for (const video of videos)
      expect(S5_5, video.id).toMatch(
        new RegExp(`\`${video.id}\`, ${video.length},[^"]*\\("${video.caption}"\\)`),
      );
    expect(SCENES.some((scene) => scene.id === 'pris')).toBe(true);
  });
});

describe('the Hands as Narrators scene’s video (facts.md §6 "Videos (D85)", D89)', () => {
  it('lists the paper’s own video under the scene, as a whiteboard summary of the paper', () => {
    const { caption, videos } = SCENE_VIDEOS.reuptake!;
    expect(caption).toBe('On video, a whiteboard summary of the paper:');
    const paper = withVideo.find((pub) => pub.id === 'icids-2026-hands-as-narrators')!;
    expect(SCENES.find((scene) => scene.id === 'reuptake')!.paper).toBe(paper.id);
    // The same video as the publication lists link, with the same length; its caption is the
    // start of its title as uploaded.
    expect(videos).toEqual([
      { id: paper.video!.id, caption: 'Hands as Narrators', length: paper.video!.length },
    ]);
    expect(paper.video!.title.startsWith(`${videos[0]!.caption}:`)).toBe(true);
    expect(S6_VIDEOS.replace(/\s+/g, ' ')).toContain(
      `[1]'s video is also listed under the Hands as Narrators scene (§5.8, D89; on /scenes/ since D109), as "${caption} ${videos[0]!.caption} (${videos[0]!.length})".`,
    );
  });
});

describe('the IoT build’s video (facts.md §7)', () => {
  it('keeps zzlthBSD1ns with the neutral caption', () => {
    const iot = build('iot-curiosity-detector');
    expect(iot.video).toEqual({
      id: 'zzlthBSD1ns',
      title: '2021 UF IoT Design Competition entry video',
    });
    const row = S7.split('\n').find((line) => line.startsWith('| IoT Curiosity Detector'))!;
    expect(row).toContain(
      '`zzlthBSD1ns`, captioned neutrally "2021 UF IoT Design Competition entry video"',
    );
    expect(row).not.toMatch(/confirm this video/);
    // Neutral: no Tracker Toolbox, no paper, no placement.
    expect(iot.video!.title).not.toMatch(/Tracker|Toolbox|paper|HCII|place|winner|award|prize/i);
  });
});

describe('every video the site links', () => {
  const shown = [
    ...withVideo.map((pub) => pub.video!.id),
    ...clips.map((clip) => clip.id),
    ...sceneVideos.map((video) => video.id),
    build('iot-curiosity-detector').video!.id,
  ];

  it('has a well-formed id, once in each place, and a length in m:ss', () => {
    expect(shown).toHaveLength(11);
    // One video is in two places: the ICIDS 2026 paper's, in the publication lists and under
    // the scene drawn from the paper (D89).
    expect(shown.filter((id, index) => shown.indexOf(id) !== index)).toEqual(['RTCDxiQVwL8']);
    for (const id of shown) {
      expect(() => youtubeId.parse(id), id).not.toThrow();
      expect(isVideoId(id), id).toBe(true);
      expect(watchUrl(id)).toBe(`https://www.youtube.com/watch?v=${id}`);
    }
    for (const { length } of [...clips, ...sceneVideos])
      expect(() => videoLength.parse(length), length).not.toThrow();
  });

  // The strict family rule for YouTube titles (D54) reads any "twins" as children, so it also
  // stops the DTRUE paper's "Urban Digital Twins" (privacy-rules.ts is that broad on purpose).
  // That one title passes the page-text rules as it is, and the strict rule once its subject is
  // put in other words; every other title and caption passes the strict rule as it is.
  it('shows only titles and captions that pass the latest-video card’s title filter (D54)', () => {
    const texts = [
      ...withVideo.map((pub) => pub.video!.title),
      ...clips.map((clip) => clip.caption),
      SCENE_VIDEOS.pris!.caption,
      SCENE_VIDEOS.reuptake!.caption,
      ...sceneVideos.map((video) => video.caption),
      build('iot-curiosity-detector').video!.title,
    ];
    const subject = /\bDigital Twins\b/;
    const failing = texts.filter((text) => !isPublishableVideoTitle(text));
    expect(failing).toEqual([
      'A Design Framework for Gamified, LLM-Assisted Crowd-Sourced Urban Digital Twins | DTRUE 2026',
    ]);
    for (const text of texts) {
      expect(isPublishableText(text), text).toBe(true);
      expect(isPublishableVideoTitle(text.replace(subject, 'Digital Models')), text).toBe(true);
    }
  });
});

describe('videos kept off the site (facts.md §7 "Kept off the site (D85)")', () => {
  /** Every file under a folder, with the folders git ignores (and .git) left out. */
  const IGNORED = new Set([
    '.git',
    'node_modules',
    'dist',
    '.astro',
    '.cache',
    '.wrangler',
    'test-results',
    'playwright-report',
    'blob-report',
    'coverage',
  ]);
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name);
      if (!entry.isDirectory()) return [path];
      const rel = relative(ROOT, path);
      if (IGNORED.has(entry.name) || entry.name.startsWith('lighthouse-')) return [];
      if (rel === join('src', 'generated') || rel === join('.claude', 'worktrees')) return [];
      return files(path);
    });
  const repository = files(ROOT);
  const KNOWN_FILES = [join('content', 'facts.md'), join('source', 'old-site', 'index.html')];
  const inSite = (path: string) => /^(?:src|public)[\\/]/.test(relative(ROOT, path));
  const shownIds = [
    ...withVideo.map((pub) => pub.video!.id),
    ...clips.map((clip) => clip.id),
    ...sceneVideos.map((video) => video.id),
  ];

  it('holds nineteen fingerprints, none of a video the site shows', () => {
    expect(KEPT_OFF_VIDEO_FINGERPRINTS).toHaveLength(19);
    expect(new Set(KEPT_OFF_VIDEO_FINGERPRINTS).size).toBe(19);
    for (const print of KEPT_OFF_VIDEO_FINGERPRINTS) expect(print).toMatch(/^[0-9a-f]{16}$/);
    expect(videoFingerprint('RTCDxiQVwL8')).toBe(
      createHash('sha256').update('RTCDxiQVwL8').digest('hex').slice(0, 16),
    );
    // Every video id in the site's content: the papers', the clips', and the build pages'.
    const buildIds = readdirSync(join(ROOT, 'src', 'content', 'builds'))
      .filter((name) => /\.mdx?$/.test(name))
      .map((name) => build(name.replace(/\.mdx?$/, '')).video?.id)
      .filter((id): id is string => Boolean(id));
    expect(buildIds.length).toBeGreaterThanOrEqual(4);
    for (const id of [...shownIds, ...buildIds]) expect(isKeptOffVideo(id), id).toBe(false);
    // The two old-site videos facts.md already named are on the list, and the line says so.
    expect(OLD_SITE).toHaveLength(2);
    for (const id of OLD_SITE) expect(isKeptOffVideo(id), id).toBe(true);
    const oldSite = between('\nOther videos from the old site', '\n\n');
    expect(oldSite).toMatch(/Both stay off the site \(D85\)\.\n?$/);
    expect(oldSite).not.toMatch(/participant|unlisted|name|course|stimul/i);
  });

  it('writes no kept-off id in the repository but those two, with no reason beside them', () => {
    expect(repository.length).toBeGreaterThan(150);
    expect(repository.some((path) => inSite(path))).toBe(true);
    // Ids in a URL, a code span or a quotation; a longer run of the same characters is no id.
    expect(
      videoIdCandidates('watch?v=_oHP-38q3WE&t=1, `aefMSev-VF4`, "IsHO9hOn53g" notAnIdBecauseLong'),
    ).toEqual(['_oHP-38q3WE', 'aefMSev-VF4', 'IsHO9hOn53g']);
    const found: string[] = [];
    const known: string[] = [];
    for (const path of repository) {
      const rel = relative(ROOT, path);
      for (const id of new Set(videoIdCandidates(readFileSync(path, 'latin1')))) {
        if (!isKeptOffVideo(id)) continue;
        // Already public before D85: facts.md §7 and the old site's own page.
        if (OLD_SITE.includes(id) && KNOWN_FILES.includes(rel)) known.push(`${id} in ${rel}`);
        else found.push(`${id} in ${rel}`);
      }
    }
    expect(found).toEqual([]);
    // The search does find what is there: the two old-site ids, in both files.
    expect(known.sort()).toEqual(
      KNOWN_FILES.flatMap((file) => OLD_SITE.map((id) => `${id} in ${file}`)).sort(),
    );
    // facts.md names the groups the decision keeps off, and no id among them.
    expect(videoIdCandidates(KEPT_OFF_TEXT).filter(isKeptOffVideo)).toEqual([]);
    expect(KEPT_OFF_TEXT).toMatch(/kept-off-videos\.ts/);
  });

  it('keeps "PRIT" out of every page source', () => {
    for (const path of repository.filter(inSite))
      expect(readFileSync(path, 'latin1'), relative(ROOT, path)).not.toMatch(/\bPRIT/);
  });
});
