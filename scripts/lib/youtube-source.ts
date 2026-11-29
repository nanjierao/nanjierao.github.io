// The latest YouTube video for the homepage card (D50, D54, D62), with its fallbacks: two feed
// addresses, retries with pauses, and the last result that worked. The build script keeps that
// last result in .cache/external/, which GitHub Actions carries between runs (actions/cache), so
// a feed outage at build time shows the last known video instead of hiding the card.
// Everything that touches the network or the disk comes in through `deps`, so tests can run it.
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ExternalData } from '../../src/lib/external-types.ts';
import {
  YOUTUBE_FEED_URLS,
  isChannelFeed,
  isVideoId,
  parseFeed,
  thumbnailUrl,
  watchUrl,
  type VideoItem,
} from '../../src/lib/youtube.ts';
import { UnusableResponseError, firstSuccess } from './fetch-retry.ts';

export const LAST_GOOD_FILE = 'youtube.json';
export const THUMBNAIL_FILE = 'latest-video.jpg';
/** A remembered video older than this is no longer shown as the latest. */
export const LAST_GOOD_MAX_AGE_DAYS = 30;
const MAX_THUMBNAIL_BYTES = 2_000_000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface LastGoodVideo {
  /** When the feed last worked (ISO timestamp). */
  savedAt: string;
  latest: VideoItem;
  /** THUMBNAIL_FILE when a thumbnail was kept beside the record, else null. */
  thumbnail: string | null;
}

/**
 * What the cache file holds: a video, or `latest: null` when the last feed that worked had none
 * to show. That empty record is written rather than deleting the file, so the Actions cache
 * saves it and an older video can't come back at the next outage.
 */
type LastGoodRecord = LastGoodVideo | { savedAt: string; latest: null; thumbnail: null };

export interface YouTubeDeps {
  /** Fetches a feed; throws `HttpError` (or a network error) when it fails. */
  fetchText: (url: string) => Promise<string>;
  fetchBytes: (url: string) => Promise<Buffer>;
  /** Re-encodes a thumbnail: proves it is an image and drops any metadata. */
  cleanThumbnail: (bytes: Buffer) => Promise<Buffer>;
  /** facts.md §15 rules plus the strict family rule (D54). */
  isPublishableTitle: (title: string) => boolean;
  /** The videos the decision of Nov 29, 2026 keeps off the site (D85, kept-off-videos.ts). */
  isKeptOff: (id: string) => boolean;
  flags: { showTitle: boolean; showThumbnail: boolean };
  /** src/generated/: where the build reads the thumbnail from. */
  outDir: string;
  /** Where the last good result is kept between builds; null keeps nothing (fixtures, tests). */
  cacheDir: string | null;
  now: Date;
  /** Pauses between rounds of attempts (see firstSuccess). */
  delays: readonly number[];
  sleep?: (ms: number) => Promise<void>;
  log: (message: string) => void;
}

function describe(error: unknown): string {
  if (error instanceof Error) return error.name === 'TimeoutError' ? 'timeout' : error.message;
  return 'unknown error';
}

/**
 * Validates a remembered result. The cache is written only by this repository's own builds on
 * main, but it is read as untrusted input all the same: a well-formed video ID, a title and a
 * date survive, and the watch URL is rebuilt from the ID.
 */
export function parseLastGood(
  raw: unknown,
  now: Date,
  maxAgeDays = LAST_GOOD_MAX_AGE_DAYS,
): LastGoodVideo | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const record = raw as Record<string, unknown>;
  const savedAt = typeof record.savedAt === 'string' ? Date.parse(record.savedAt) : Number.NaN;
  if (Number.isNaN(savedAt)) return null;
  const age = now.getTime() - savedAt;
  // A record from the future (clock skew beyond a day) or older than the limit doesn't count.
  if (age < -DAY_MS || age > maxAgeDays * DAY_MS) return null;
  const latest = record.latest as Record<string, unknown> | null | undefined;
  if (typeof latest !== 'object' || latest === null) return null;
  const { id, title, published } = latest;
  if (!isVideoId(id) || typeof title !== 'string' || title.length > 200) return null;
  if (typeof published !== 'string' || Number.isNaN(Date.parse(published))) return null;
  const thumbnail = record.thumbnail === THUMBNAIL_FILE ? THUMBNAIL_FILE : null;
  return {
    savedAt: new Date(savedAt).toISOString(),
    latest: { id, title, published, url: watchUrl(id) },
    thumbnail,
  };
}

/**
 * Newest video whose title may be shown (D54), or the newest video while titles are off; never
 * one the site keeps off (D85).
 */
function choose(videos: VideoItem[], deps: YouTubeDeps): VideoItem | null {
  const listed = videos.filter((video) => !deps.isKeptOff(video.id));
  if (!deps.flags.showTitle) return listed[0] ?? null;
  return listed.find((video) => deps.isPublishableTitle(video.title)) ?? null;
}

/**
 * While titles are off, keep the title out of the build data and out of what is cached from now
 * on (a record cached earlier loses its title the first time it is used; see fromLastGood).
 */
function forBuild(video: VideoItem, deps: YouTubeDeps): VideoItem {
  return deps.flags.showTitle ? video : { ...video, title: '' };
}

async function writeThumbnail(bytes: Buffer, deps: YouTubeDeps): Promise<string> {
  if (bytes.length > MAX_THUMBNAIL_BYTES) throw new Error('thumbnail too large');
  await writeFile(join(deps.outDir, THUMBNAIL_FILE), await deps.cleanThumbnail(bytes));
  return THUMBNAIL_FILE;
}

/** Downloads the thumbnail so Astro's image pipeline can process it (no hot-linking). */
async function saveThumbnail(id: string, deps: YouTubeDeps): Promise<string | null> {
  try {
    const bytes = await firstSuccess([thumbnailUrl(id)], deps.fetchBytes, {
      delays: deps.delays.slice(0, 1),
      sleep: deps.sleep,
      onRetry: (message) => deps.log(`YouTube thumbnail: ${message}`),
    });
    return await writeThumbnail(bytes, deps);
  } catch (error) {
    deps.log(`YouTube: thumbnail not available (${describe(error)})`);
    return null;
  }
}

async function writeRecord(record: LastGoodRecord, deps: YouTubeDeps): Promise<void> {
  if (!deps.cacheDir) return;
  await mkdir(deps.cacheDir, { recursive: true });
  await writeFile(join(deps.cacheDir, LAST_GOOD_FILE), `${JSON.stringify(record, null, 2)}\n`);
}

async function readRecord(deps: YouTubeDeps): Promise<unknown> {
  if (!deps.cacheDir) return undefined;
  const file = join(deps.cacheDir, LAST_GOOD_FILE);
  if (!existsSync(file)) return undefined;
  try {
    return JSON.parse(await readFile(file, 'utf8')) as unknown;
  } catch {
    return null;
  }
}

/** Keeps this result for the next build, in case the feed fails then. */
async function remember(video: VideoItem, thumbnail: string | null, deps: YouTubeDeps) {
  if (!deps.cacheDir) return;
  try {
    await mkdir(deps.cacheDir, { recursive: true });
    if (thumbnail) {
      const bytes = await readFile(join(deps.outDir, thumbnail));
      await writeFile(join(deps.cacheDir, THUMBNAIL_FILE), bytes);
    }
    await writeRecord(
      {
        savedAt: deps.now.toISOString(),
        latest: video,
        thumbnail: thumbnail ? THUMBNAIL_FILE : null,
      },
      deps,
    );
  } catch (error) {
    deps.log(`YouTube: couldn't keep this result for the next build (${describe(error)})`);
  }
}

/** The feed worked and had nothing to show: make sure no older video comes back later. */
async function forget(deps: YouTubeDeps): Promise<void> {
  if (!deps.cacheDir) return;
  try {
    await rm(join(deps.cacheDir, THUMBNAIL_FILE), { force: true });
    await writeRecord({ savedAt: deps.now.toISOString(), latest: null, thumbnail: null }, deps);
  } catch (error) {
    deps.log(`YouTube: couldn't clear the earlier result (${describe(error)})`);
  }
}

/**
 * The feed worked but the thumbnail download didn't: reuse the kept thumbnail if it belongs to
 * the same video.
 */
async function keptThumbnailFor(id: string, deps: YouTubeDeps): Promise<string | null> {
  const record = parseLastGood(await readRecord(deps), deps.now);
  if (!deps.cacheDir || !record || record.latest.id !== id || !record.thumbnail) return null;
  try {
    const name = await writeThumbnail(await readFile(join(deps.cacheDir, record.thumbnail)), deps);
    deps.log('YouTube: using the kept thumbnail of the same video');
    return name;
  } catch {
    return null;
  }
}

/** The last result that worked, if it is recent and still passes today's filters. */
async function fromLastGood(deps: YouTubeDeps): Promise<ExternalData['youtube']> {
  const raw = await readRecord(deps);
  if (raw === undefined) {
    deps.log('YouTube: no earlier result to fall back on; the card stays hidden');
    return null;
  }
  if (typeof raw === 'object' && raw !== null && (raw as { latest?: unknown }).latest === null) {
    deps.log('YouTube: the last feed that worked had no video to show; the card stays hidden');
    return null;
  }
  const record = parseLastGood(raw, deps.now);
  if (!record) {
    deps.log('YouTube: the earlier result is unreadable or too old; the card stays hidden');
    return null;
  }
  const { latest } = record;
  if (deps.isKeptOff(latest.id)) {
    deps.log('YouTube: the earlier result is a video kept off the site; the card stays hidden');
    return null;
  }
  if (deps.flags.showTitle && (!latest.title || !deps.isPublishableTitle(latest.title))) {
    deps.log("YouTube: the earlier result's title doesn't pass the filters; the card stays hidden");
    return null;
  }
  if (!deps.flags.showTitle && latest.title) {
    // Titles were switched off after this was cached: drop the title from the cache too.
    try {
      await writeRecord({ ...record, latest: { ...latest, title: '' } }, deps);
    } catch (error) {
      deps.log(`YouTube: couldn't update the earlier result (${describe(error)})`);
    }
  }
  let thumbnail: string | null = null;
  if (deps.flags.showThumbnail && record.thumbnail && deps.cacheDir) {
    try {
      thumbnail = await writeThumbnail(await readFile(join(deps.cacheDir, record.thumbnail)), deps);
    } catch (error) {
      deps.log(`YouTube: the earlier thumbnail isn't usable (${describe(error)})`);
    }
  }
  deps.log(
    `YouTube: showing the latest video from the last feed that worked (${record.savedAt.slice(0, 10)})`,
  );
  return { latest: forBuild(latest, deps), thumbnail };
}

/** The video for the homepage card, or null to hide the card. Never throws. */
export async function loadLatestVideo(deps: YouTubeDeps): Promise<ExternalData['youtube']> {
  let videos: VideoItem[];
  try {
    videos = await firstSuccess(
      YOUTUBE_FEED_URLS,
      async (url) => {
        const xml = await deps.fetchText(url);
        const found = parseFeed(xml);
        // An error page served with 200 is an outage; the channel's own feed with no entries is
        // a real answer (every video private or removed) and must not bring back an older one.
        if (found.length === 0 && !isChannelFeed(xml)) {
          throw new UnusableResponseError('the answer was not the channel feed');
        }
        return found;
      },
      {
        delays: deps.delays,
        sleep: deps.sleep,
        onRetry: (message) => deps.log(`YouTube: ${message}`),
      },
    );
  } catch (error) {
    deps.log(`YouTube: feed not available (${describe(error)})`);
    return fromLastGood(deps).catch((fallbackError: unknown) => {
      deps.log(`YouTube: unexpected error (${describe(fallbackError)}); the card stays hidden`);
      return null;
    });
  }
  try {
    const latest = choose(videos, deps);
    const newer = latest ? videos.slice(0, videos.indexOf(latest)) : videos;
    const keptOff = newer.filter((video) => deps.isKeptOff(video.id)).length;
    const filtered = newer.length - keptOff;
    if (filtered > 0) deps.log(`YouTube: skipped ${filtered} newer video(s) by the title filter`);
    if (keptOff > 0) deps.log(`YouTube: skipped ${keptOff} newer video(s) kept off the site`);
    if (!latest) {
      // The feed worked, so this is the answer: forget any older result rather than fall back
      // to it during a later outage.
      deps.log(
        videos.length === 0
          ? 'YouTube: the feed lists no videos; the card stays hidden'
          : 'YouTube: no publishable video in the feed; the card stays hidden',
      );
      await forget(deps);
      return null;
    }
    const video = forBuild(latest, deps);
    let thumbnail: string | null = null;
    if (deps.flags.showThumbnail) {
      thumbnail =
        (await saveThumbnail(latest.id, deps)) ?? (await keptThumbnailFor(latest.id, deps));
    }
    deps.log(`YouTube: latest video found${thumbnail ? ' with thumbnail' : ''}`);
    await remember(video, thumbnail, deps);
    return { latest: video, thumbnail };
  } catch (error) {
    deps.log(`YouTube: unexpected error (${describe(error)}); the card stays hidden`);
    return null;
  }
}
