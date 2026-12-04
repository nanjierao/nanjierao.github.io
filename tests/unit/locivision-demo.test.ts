// LociVision's old demo address (D101). The static build that public/demos/locivision/ held
// (D92) is retired: its "Mock AI" copy is gone, and the folder holds one small page that sends
// anyone with the old address to the public demo Jimmy runs on a Cloudflare Worker, the address
// the build page links (D93): LociVision's own path there, not the spatial reading's (D104). The
// page must go there before it draws anything, with a script and a refresh, and keep a plain link
// for a browser that does neither.
//
// With LOCIVISION_FORBIDDEN_STRINGS set to a local copy of the private list of household strings
// (one per line, "#" for comments; never committed here), the folder is scanned for them. It
// reports the list's line number, never the string. Without it the scan is skipped.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';

const ROOT = join(import.meta.dirname, '..', '..');
const FOLDER = join(ROOT, 'public', 'demos', 'locivision');
const PAGE = readFileSync(join(FOLDER, 'index.html'), 'utf8');

/** The demo address the build page links: the `live` field of the LociVision build. */
const BUILD = readFileSync(join(ROOT, 'src', 'content', 'builds', 'locivision.md'), 'utf8');
const TARGET = (parseYaml(BUILD.split(/^---$/m)[1]!) as { live: { href: string } }).live.href;

/** Every file under a folder, as paths relative to it. */
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory()
      ? files(path).map((inner) => `${name}/${inner}`)
      : [relative(dir, path)];
  });
}

describe('the old LociVision demo address (D101)', () => {
  it('sends visitors to the demo the build page links, on the Worker Jimmy runs (D93, D104)', () => {
    expect(TARGET).toBe('https://locivision-demo.raon-3fc.workers.dev/demos/locivision/');
  });

  it('holds the redirect page alone: none of the static build is left', () => {
    expect(files(FOLDER)).toEqual(['index.html']);
    // Nothing of that build anywhere else the site serves from, either.
    const leftovers = files(join(ROOT, 'public')).filter((path) =>
      /pyodide|\.whl$|pylib\.zip$|state\.zip$|py\.worker|DemoBanner/i.test(path),
    );
    expect(leftovers).toEqual([]);
  });

  it('goes there before drawing anything: a script and a zero-second refresh in the head', () => {
    const [head, body] = PAGE.split('<body>');
    expect(body, 'the page has a body').toBeDefined();
    expect(head).toContain(`window.location.replace('${TARGET}');`);
    expect(head).toContain(`<meta http-equiv="refresh" content="0; url=${TARGET}" />`);
    expect(head).toContain(`<link rel="canonical" href="${TARGET}" />`);
    expect(head).toContain('<meta name="robots" content="noindex" />');
    expect(head).toContain('<meta name="color-scheme" content="light dark" />');
    expect(PAGE).toMatch(/<html lang="en">/);
    expect(PAGE).toMatch(/<title>LociVision demo<\/title>/);
  });

  it('keeps one plain link to the demo, for a browser that neither runs scripts nor refreshes', () => {
    const body = PAGE.split('<body>')[1]!;
    const links = [...body.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)];
    expect(links.map(([, href]) => href)).toEqual([TARGET]);
    expect(
      body
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    ).toBe('The LociVision demo is at locivision-demo.raon-3fc.workers.dev/demos/locivision/ .');
  });

  it('names no other address, and nothing of the old copy', () => {
    const addresses = [...PAGE.matchAll(/https?:\/\/[^\s"'<)]+/g)].map(([url]) => url);
    expect(new Set(addresses)).toEqual(new Set([TARGET]));
    expect(PAGE).not.toMatch(/mock|pyodide|github/i);
  });

  const list = process.env.LOCIVISION_FORBIDDEN_STRINGS;
  it.skipIf(!list)('contains none of the forbidden strings (local list)', () => {
    expect(existsSync(list!), 'LOCIVISION_FORBIDDEN_STRINGS names no file').toBe(true);
    const strings = readFileSync(list!, 'utf8')
      .split('\n')
      .map((line, index) => ({ line: index + 1, value: line }))
      .filter(({ value }) => value && !value.startsWith('#'));
    expect(strings.length).toBeGreaterThan(0);
    const found: string[] = [];
    for (const path of files(FOLDER)) {
      const content = readFileSync(join(FOLDER, path), 'utf8');
      for (const { line, value } of strings) {
        // The list's line number only: the strings themselves never reach a log.
        if (content.includes(value)) found.push(`${path}: forbidden string on line ${line}`);
      }
    }
    expect(found).toEqual([]);
  });
});
