// Videos from Jimmy's YouTube channel on the site (D85): two papers' "Video" links in the
// publication lists, the puppet system's development clips, and two clips under the home page's
// Kinect scene. All are plain links to YouTube: nothing loads from YouTube until a visitor
// follows one. tests/unit/videos.test.ts holds the ids, captions and lengths to facts.md; here,
// the built site is also searched for the videos D85 keeps off (scripts/lib/kept-off-videos.ts).
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { isKeptOffVideo, videoIdCandidates } from '../../scripts/lib/kept-off-videos.ts';

/** Keep every test offline: only the local preview server answers. */
async function isolate(page: Page): Promise<string[]> {
  const external: string[] = [];
  await page.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    external.push(new URL(route.request().url()).host);
    await route.abort();
  });
  return external;
}

const watch = (id: string) => `https://www.youtube.com/watch?v=${id}`;

const PAPER_VIDEOS = [
  { entry: 'icids-2026-hands-as-narrators', id: 'RTCDxiQVwL8', length: '4:19', iso: 'PT4M19S' },
  { entry: 'dtrue-2026-csudt-framework', id: 'XIZID45ag-c', length: '0:50', iso: 'PT0M50S' },
] as const;

const CLIPS = [
  ['FoXoNwqj9wM', 'Tracking an ELX Lab logo marker with a YOLOv3 detector', '1:09'],
  ['_oHP-38q3WE', 'A BBC micro:bit sending its rotation over Bluetooth into opentrack', '0:33'],
  ['EvBlIlv02aI', 'Tracking a puppet hung on a hanger in a Kinect’s infrared image', '0:40'],
  [
    'IsHO9hOn53g',
    'The puppet system tracked in six degrees of freedom with six rigid bodies in OptiTrack’s Motive',
    '0:47',
  ],
  [
    'aefMSev-VF4',
    'A teddy-bear puppet with markers, tracked in OptiTrack as it is twisted',
    '0:30',
  ],
] as const;

test.describe('paper videos in the publication lists (D85)', () => {
  for (const path of ['/publications/', '/cv/']) {
    test(`${path} links exactly two videos, each in its paper's entry, with its length`, async ({
      page,
    }) => {
      const external = await isolate(page);
      await page.goto(path);
      const main = page.locator('main');
      await expect(main.getByRole('link', { name: 'Video', exact: true })).toHaveCount(2);
      // No other video: the CV's other YouTube links are the channel's (facts.md §13).
      await expect(main.locator('a[href*="youtube.com/watch"]')).toHaveCount(2);
      for (const { entry, id, length, iso } of PAPER_VIDEOS) {
        const item = page.locator(`li[id="${entry}"]`);
        const link = item.getByRole('link', { name: 'Video', exact: true });
        await expect(link).toHaveAttribute('href', watch(id));
        const time = item.locator('.pub__video time');
        await expect(time).toHaveText(length);
        await expect(time).toHaveAttribute('datetime', iso);
        await expect(item.locator('.pub__video')).toHaveText(`Video (${length})`);
      }
      // ICIDS 2026 has a DOI: "Paper · Video (4:19)". DTRUE 2026 has none: "Video (0:50)".
      // On /publications/ (D112) the row names the DOI and goes on to the paper's other actions.
      const full = path === '/publications/';
      const links = full ? '.pub__actions' : '.pub__links';
      await expect(page.locator(`li[id="icids-2026-hands-as-narrators"] ${links}`)).toHaveText(
        full ? /^DOI\s*·\s*Video \(4:19\)\s*·\s*Project/ : 'Paper · Video (4:19)',
      );
      await expect(page.locator(`li[id="dtrue-2026-csudt-framework"] ${links}`)).toHaveText(
        full ? /^Video \(0:50\)\s*·\s*Project/ : 'Video (0:50)',
      );
      // The puppet and AR papers' videos stay on their build pages.
      for (const entry of ['hcii-2021-puppet-system', 'ieeevr-2020-ar-smart-glasses'])
        await expect(page.locator(`li[id="${entry}"] a[href*="youtube"]`)).toHaveCount(0);
      expect(external).toEqual([]);
    });
  }

  test('the links wrap on a 320 px phone without sideways scrolling', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 320, height: 800 });
    for (const path of ['/publications/', '/cv/']) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320);
    }
  });
});

test.describe('development clips on the puppet system page (D85)', () => {
  const PATH = '/builds/puppet-system/';

  test('lists the five clips, oldest first, as links with their lengths, after the video', async ({
    page,
  }) => {
    const external = await isolate(page);
    await page.goto(PATH);
    const section = page.locator('section[data-clips]');
    await expect(section.getByRole('heading', { level: 2 })).toHaveText('Development clips');
    await expect(section.locator('p').first()).toHaveText(
      'Short clips from my YouTube channel, oldest first.',
    );
    const items = section.locator('li');
    await expect(items).toHaveCount(CLIPS.length);
    for (const [index, [id, caption, length]] of CLIPS.entries()) {
      const item = items.nth(index);
      await expect(item).toHaveText(`${caption} (${length})`);
      await expect(item.getByRole('link')).toHaveText(caption);
      await expect(item.getByRole('link')).toHaveAttribute('href', watch(id));
      await expect(item.locator('time')).toHaveText(length);
    }
    // Links only: no thumbnail, no player and no script in the section.
    await expect(section.locator('iframe, img, video, picture, script, yt-facade')).toHaveCount(0);
    // After the paper's video, whose facade stays as it was.
    const order = await page
      .locator('#video-heading, #clips-heading')
      .evaluateAll((headings) => headings.map((h) => h.id));
    expect(order).toEqual(['video-heading', 'clips-heading']);
    await expect(page.locator('yt-facade')).toHaveAttribute('data-id', 'OX2zRUeDojg');
    expect(external).toEqual([]);
  });

  test('is the same without JavaScript, and fits a 320 px phone', async ({ browser }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 320, height: 800 },
    });
    const page = await context.newPage();
    await isolate(page);
    await page.goto(PATH);
    await expect(page.locator('section[data-clips] li a')).toHaveCount(CLIPS.length);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await context.close();
  });

  test('lists clips on no other build page', async ({ page }) => {
    await isolate(page);
    for (const path of [
      '/builds/cs-udt/',
      '/builds/gaze-log-platform/',
      '/builds/ar-smart-glasses/',
    ]) {
      await page.goto(path);
      await expect(page.locator('section[data-clips]'), path).toHaveCount(0);
    }
  });

  test('the IoT build’s video keeps its neutral caption, once the page is published', async ({
    page,
  }) => {
    await isolate(page);
    const response = await page.goto('/builds/iot-curiosity-detector/');
    test.skip(response?.status() === 404, 'The page is still a draft (its build file’s TODO).');
    await expect(page.locator('yt-facade')).toHaveAttribute('data-id', 'zzlthBSD1ns');
    await expect(page.locator('.yt-facade__title')).toHaveText(
      'Play video: 2021 UF IoT Design Competition entry video',
    );
  });

  test('has no accessibility violations in the clips, light or dark', async ({ page }) => {
    await isolate(page);
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto(PATH);
      const results = await new AxeBuilder({ page })
        .include('section[data-clips]')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
    }
  });
});

test.describe('videos under the Kinect scene of PRIS (D85)', () => {
  const SK = '#scenes .sk';
  const LINE =
    'On video, an early in-person classroom prototype: Dictation and keyword extraction (0:25) · Kinect voice direction (1:56)';

  test('links the two clips under the scene’s source line, as plain links', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await isolate(page);
    await page.goto('/scenes/');
    await page.locator(`${SK} [data-scene-button="pris"]`).click();
    const scene = page.locator(`${SK} [data-scene="pris"]`);
    const videos = scene.locator('[data-scene-videos]');
    await expect(videos).toBeVisible();
    await expect(videos).toHaveText(LINE);
    const links = videos.getByRole('link');
    await expect(links).toHaveText(['Dictation and keyword extraction', 'Kinect voice direction']);
    await expect(links.nth(0)).toHaveAttribute('href', watch('VnpJglItobY'));
    await expect(links.nth(1)).toHaveAttribute('href', watch('onOOgWkIIiA'));
    await expect(videos.locator('time')).toHaveText(['0:25', '1:56']);
    // Right after the source line, and the scene still cites no paper (D75).
    expect(
      await videos.evaluate((el) => el.previousElementSibling?.classList.contains('sk__source')),
    ).toBe(true);
    await expect(scene.locator('.sk__paper')).toHaveCount(0);
    // One other scene lists a video: Hands as Narrators, its paper's own (D89). No page says
    // "PRIT".
    await expect(page.locator(`${SK} [data-scene-videos]`)).toHaveCount(2);
    await expect(page.locator(`${SK} [data-scene="reuptake"] [data-scene-videos]`)).toHaveCount(1);
    expect(await page.locator('body').innerText()).not.toMatch(/\bPRIT/);
    expect(await page.content()).not.toMatch(/\bPRIT/);
  });

  test('is there without JavaScript, in the finished scene', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await isolate(page);
    await page.goto('/scenes/');
    const videos = page.locator(`${SK} [data-scene="pris"] [data-scene-videos]`);
    await expect(videos).toBeVisible();
    await expect(videos).toHaveText(LINE);
    await expect(videos.getByRole('link')).toHaveCount(2);
    await context.close();
  });

  test('has no accessibility violations in the scene, light or dark', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await isolate(page);
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto('/scenes/');
      await page.locator(`${SK} [data-scene-button="pris"]`).click();
      const results = await new AxeBuilder({ page })
        .include(`${SK} [data-scene="pris"] [data-scene-videos]`)
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
    }
  });
});

test.describe('the paper video under the Hands as Narrators scene (D89)', () => {
  const SK = '#scenes .sk';
  const LINE = 'On video, a whiteboard summary of the paper: Hands as Narrators (4:19)';

  test('links the paper’s own video after the source line, before the reference', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await isolate(page);
    await page.goto('/scenes/');
    await page.locator(`${SK} [data-scene-button="reuptake"]`).click();
    const scene = page.locator(`${SK} [data-scene="reuptake"]`);
    const videos = scene.locator('[data-scene-videos]');
    await expect(videos).toBeVisible();
    await expect(videos).toHaveText(LINE);
    await expect(videos.getByRole('link')).toHaveText(['Hands as Narrators']);
    await expect(videos.getByRole('link')).toHaveAttribute('href', watch('RTCDxiQVwL8'));
    await expect(videos.locator('time')).toHaveAttribute('datetime', 'PT4M19S');
    expect(
      await videos.evaluate((el) => [
        el.previousElementSibling?.classList.contains('sk__source'),
        el.nextElementSibling?.classList.contains('sk__paper'),
      ]),
    ).toEqual([true, true]);
  });

  test('has no accessibility violations, light or dark', async ({ page }) => {
    await isolate(page);
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto('/scenes/');
      await page.locator(`${SK} [data-scene-button="reuptake"]`).click();
      const results = await new AxeBuilder({ page })
        .include(`${SK} [data-scene="reuptake"] [data-scene-videos]`)
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
    }
  });
});

test.describe('videos kept off the site (D85)', () => {
  const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)],
    );

  test('the built site holds none of their ids, and no page says "PRIT"', () => {
    const built = files(DIST);
    expect(built.filter((path) => path.endsWith('.html')).length).toBeGreaterThan(20);
    const found: string[] = [];
    for (const path of built) {
      const text = readFileSync(path, 'latin1');
      for (const id of new Set(videoIdCandidates(text)))
        if (isKeptOffVideo(id)) found.push(`${id} in ${relative(DIST, path)}`);
      if (/\.(?:html|js|css|json|xml|txt)$/.test(path) && /\bPRIT/.test(text))
        found.push(`"PRIT" in ${relative(DIST, path)}`);
    }
    expect(found).toEqual([]);
  });
});
