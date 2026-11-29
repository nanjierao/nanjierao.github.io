// Videos on Jimmy's YouTube channel that the site never shows (D85, facts.md §7 "Kept off the
// site"). The decision of Nov 29, 2026 names 19 of them by id. Apart from the two old-site
// videos facts.md §7 named before it, this public repository does not write those ids down,
// since a list of them would point readers at the very videos the decision keeps away; it keeps
// a fingerprint of each instead: the first 16 hex digits of the SHA-256 of the id, as
// check:privacy fingerprints its findings. To add one, compute videoFingerprint(id) in
// a one-off command, so that the id itself is written nowhere, and add the result here.
//
// Two places read the list: the latest-video card's loader (scripts/lib/youtube-source.ts), which
// skips these videos as it skips titles the filter stops (D54), and tests/unit/videos.test.ts and
// tests/e2e/videos.spec.ts, which look for them in src/, public/ and the built site.
import { createHash } from 'node:crypto';

/** One fingerprint per video, in no particular order. */
export const KEPT_OFF_VIDEO_FINGERPRINTS: readonly string[] = [
  '177a3ec858f73a26',
  '22ff61a0d6670580',
  '3f0f4f5d07a1eb2d',
  '4b0e70860d6d2eca',
  '4cb85b1bd2bfe111',
  '4da1bc77db1ec8ba',
  '55680ef1a3a020f4',
  '880f44062da0c776',
  '922e77b2c78668fc',
  'b59bdb195f9f4e27',
  'b740dc8480725d86',
  'bcf4b6d9aa4fca64',
  'c333f99c4962d9b1',
  'c440c32a8936b80b',
  'c67d56243f52dd53',
  'ce32fdaa4627f9d7',
  'e99ccf171da05897',
  'eed155e85519d9d3',
  'f9a8e4c84c15af5a',
];

const KEPT_OFF = new Set(KEPT_OFF_VIDEO_FINGERPRINTS);

/** The fingerprint of a video id: the first 16 hex digits of its SHA-256. */
export function videoFingerprint(id: string): string {
  return createHash('sha256').update(id).digest('hex').slice(0, 16);
}

/** Whether the decision of Nov 29, 2026 (D85) keeps this video off the site. */
export function isKeptOffVideo(id: string): boolean {
  return KEPT_OFF.has(videoFingerprint(id));
}

/**
 * Every run of exactly 11 letters, digits, "_" or "-" in a text: the places a YouTube video id
 * can stand, in a URL, a quotation or a code span.
 */
export function videoIdCandidates(text: string): string[] {
  return text.match(/(?<![A-Za-z0-9_-])[A-Za-z0-9_-]{11}(?![A-Za-z0-9_-])/g) ?? [];
}
