// What /privacy and the footer say about the demos the site links (Jimmy, Dec 11, 2026:
// "改掉对不上的说明", make every description match what the demos do). "What third parties see"
// names every host a demo reaches, as an audit of the demos observed them that day (facts.md
// §7): CS-UDT with its map and QR libraries served from this site and only its map tiles from
// OpenStreetMap; LociVision and the spatial reading on the Cloudflare Worker; and the game on
// Google AI Studio, which speaks each line through its own server and sets a cookie of its host's.
// The footer links the "Try it" hub from every page.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');
const FACTS = read('content', 'facts.md').replace(/\s+/g, ' ');

/** The privacy page's "What third parties see", as a visitor reads it: tags out, spaces collapsed. */
const THIRD_PARTIES = (() => {
  const page = read('src', 'pages', 'privacy.astro');
  const start = page.indexOf('<h2>What third parties see</h2>');
  const end = page.indexOf('<h2>Questions</h2>');
  return page
    .slice(start, end)
    .replace(/\{' '\}/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/ ([.,:;])/g, '$1');
})();

/** One entry of the list, by the words it opens with. */
const entry = (opening: string) => {
  const at = THIRD_PARTIES.indexOf(opening);
  expect(at, opening).toBeGreaterThan(-1);
  const next = THIRD_PARTIES.slice(at + opening.length).search(
    / (GitHub Pages|GitHub activity|Videos|Translation|The CS-UDT demo|LociVision and the spatial reading|Lucky’s Purple Adventure) /,
  );
  return THIRD_PARTIES.slice(at, next === -1 ? undefined : at + opening.length + next);
};

describe('/privacy: what third parties see, for every demo the site links', () => {
  it('lists the site’s hosts and each demo, in that order', () => {
    const order = [
      'GitHub Pages',
      'GitHub activity',
      'Videos',
      'Translation',
      'The CS-UDT demo',
      'LociVision and the spatial reading',
      'Lucky’s Purple Adventure',
    ].map((name) => THIRD_PARTIES.indexOf(name));
    expect(order.every((at) => at > -1)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('says CS-UDT serves its libraries itself and asks OpenStreetMap only for map tiles', () => {
    const csudt = entry('The CS-UDT demo');
    expect(csudt).toContain('loads its map software and its QR-code library from this site');
    expect(csudt).toContain('your browser asks OpenStreetMap (tile.openstreetmap.org) for them');
    expect(csudt).toContain('Nothing you enter leaves your browser');
    // The hosts it used to load them from are gone (the csudt unit serves them from this site).
    expect(THIRD_PARTIES).not.toMatch(/unpkg|cdnjs/);
    // What stays true: the reports in localStorage, and the relay QR code shown to someone.
    expect(csudt).toContain('localStorage');
    expect(csudt).toContain('only to whoever scans it');
  });

  it('names the Worker of the two demos, what a sent photo does, and what the Worker keeps', () => {
    const worker = entry('LociVision and the spatial reading');
    // The one workers.dev host the repository may hold (D93, D101).
    expect(worker).toContain('(locivision-demo.raon-3fc.workers.dev)');
    expect(worker.match(/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev/g)).toEqual([
      'locivision-demo.raon-3fc.workers.dev',
    ]);
    expect(worker).toContain('about 17 MB the first time');
    expect(worker).toContain('after a notice, the photo goes through the Worker to Claude’s API');
    // The notice comes back in a new tab or after "Not now" (observed Dec 11, 2026; facts.md §7).
    expect(worker).not.toMatch(/one-time|once/);
    expect(FACTS).toContain("agreeing is kept for the tab's session only");
    expect(worker).toContain(
      'The Worker keeps no photos and no readings, only a hashed count per IP address for its hourly limit, which expires after an hour',
    );
    // As Jimmy confirmed for the version of Dec 4, 2026 (facts.md §7).
    expect(FACTS).toContain(
      'the Worker and KV keep no photos and no readings, only the hashed counts for an hour',
    );
  });

  it('says the game’s host and Google Fonts see the visitor, and its voice sends each line', () => {
    const game = entry('Lucky’s Purple Adventure');
    expect(game).toContain('(lucky-s-purple-adventure.ai.studio)');
    expect(game).toContain('Its host and Google Fonts see your address when it loads');
    expect(game).toContain('the game sends the text of each line to its own server to be spoken');
    expect(FACTS).toContain(
      "the game sends the text of each line to its own server to be spoken (a POST to `/api/tts` on its host, with the line's text)",
    );
    // Observed on Dec 11, 2026 (facts.md §7): the voice is on by default and the setting is not
    // remembered, so it is on again at the next visit.
    expect(game).toContain(
      'The voice is on each time the game opens, even if you turned it off in its parent controls on an earlier visit',
    );
    expect(FACTS).toContain('which is the default');
    expect(FACTS).toContain(
      'The voice setting is not remembered: after "Story Voice" is turned off, a reload opens the game with the voice on again',
    );
    // It keeps the spoken lines in the browser and asks only for lines it does not hold.
    expect(game).toContain(
      'it keeps the spoken lines in your browser, so a line it has already spoken there is not sent again',
    );
    expect(FACTS).toContain('asks its server only for lines it does not hold');
    // Its host's cookie, by name and lifetime, never by value.
    expect(game).toContain('its host sets a cookie of its own, GAESA, which lasts 30 days');
    expect(FACTS).toContain(
      'Its host sets a cookie of its own, GAESA, on its responses, which expires 30 days later',
    );
    expect(THIRD_PARTIES).not.toMatch(/GAESA=/);
  });
});

describe('the footer', () => {
  it('links the "Try it" hub beside the Daily notes, on every page', () => {
    const footer = read('src', 'components', 'Footer.astro');
    const notes = footer.indexOf('<a href="/notes/">Daily notes</a>');
    const hub = footer.indexOf('<a href="/try/">Try it</a>');
    expect(notes).toBeGreaterThan(-1);
    expect(hub).toBeGreaterThan(notes);
    // Next to it: no other link between the two.
    expect(footer.slice(notes + 1, hub)).not.toContain('<a ');
  });
});
