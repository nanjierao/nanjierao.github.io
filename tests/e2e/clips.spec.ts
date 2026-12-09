// The note and the post of Dec 8, 2026 (D106). The post carries Jimmy's five silent whiteboard
// clips, served from this site: muted, looping, with controls and a poster, never autoplaying;
// each plays while half of it is on screen and none plays under reduced motion. Its video is a
// click-to-load YouTube facade. Playwright's Chromium cannot decode H.264, so the tests stand in
// for play() and check what the page asks of each clip. Real build only.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const POST = '/blog/2026-12-08-imac-blackout/';
const NOTE = '2026-12-08';
const LABELS = [
  'Silent whiteboard clip: Four Built-In Pieces',
  'Silent whiteboard clip: Pitfall 1, Detecting Screen Wake-Up',
  "Silent whiteboard clip: Pitfall 2, Why Mouse Motion Didn't Wake It",
  'Silent whiteboard clip: Shortcuts, Run Shell Script',
  'Silent whiteboard clip: Self-Healing Voice Pipeline, Closed-Loop ASR Check',
];

/** Only the local preview server answers; every other host is refused and recorded. */
async function isolate(page: Page): Promise<string[]> {
  const external: string[] = [];
  await page.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    external.push(new URL(route.request().url()).host);
    await route.abort();
  });
  return external;
}

/** Records which clips the page asks to play, in place of a decoder this browser lacks. */
async function recordPlays(page: Page) {
  await page.addInitScript(() => {
    const played: string[] = [];
    Object.assign(window, { __played: played });
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      played.push(this.getAttribute('aria-label') ?? '');
      return Promise.resolve();
    };
  });
}

const played = (page: Page) =>
  page.evaluate(() => (window as unknown as { __played: string[] }).__played);

test.describe('the note and the post of Dec 8, 2026, with five clips (D106)', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(
      (await page.request.get(POST)).status() !== 200,
      'The real build has this post; the fixture build does not',
    );
  });

  test('the post: its titles, thirty pairs, the video facade and the bash script', async ({
    page,
  }) => {
    const external = await isolate(page);
    await page.goto(POST);
    await expect(page.locator('h1')).toHaveText(
      'From a Native Blackout Script to a 100% Local AI Video Pipeline: Solving Overnight iMac Workflows at Zero Cost',
    );
    await expect(page.locator('.post__header .post__title-zh')).toHaveText(
      '从一行熄屏脚本到全本地 AI 视频流水线：用 M4 iMac 零成本解决夜间挂机痛点的完整复盘',
    );
    await expect(page.locator('.post__header time')).toHaveAttribute('datetime', '2026-12-08');
    await expect(page.locator('.post__header .tag-list li')).toHaveText([
      'macOS',
      'automation',
      'local AI',
      'video',
    ]);
    const body = page.locator('.post__body');
    await expect(body.locator('.pair')).toHaveCount(30);
    // The video waits for a click, and nothing loads from YouTube before it.
    const facade = body.locator('.pair-video yt-facade');
    await expect(facade).toHaveAttribute('data-id', '3cQPw02PDNg');
    await expect(body.locator('iframe')).toHaveCount(0);
    // The script, once in each language, in monospace on both sides.
    const scripts = body.locator('pre[data-language="bash"]');
    await expect(scripts).toHaveCount(2);
    await expect(scripts.first()).toContainText('# 4. 立即关闭显示器背光');
    await expect(scripts.nth(1)).toContainText('# 4. Cut display backlight immediately');
    const fonts = await scripts.evaluateAll((blocks) =>
      blocks.map((block) => {
        const span = block.querySelector('code span span') ?? block;
        return getComputedStyle(span).fontFamily;
      }),
    );
    for (const font of fonts) expect(font).toMatch(/^"?IBM Plex Mono/);
    // The post links its note, and the note links the post.
    await page
      .getByRole('link', { name: 'The short version: daily note for Tuesday, December 8' })
      .click();
    await expect(page).toHaveURL(new RegExp(`/notes/#${NOTE}$`));
    expect(external).toEqual([]);
  });

  test('five clips: muted, looping, with controls, a poster and a caption in each language', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(POST);
    const clips = page.locator('.post__body figure.pair-clip');
    await expect(clips).toHaveCount(5);
    // In the order of his Chinese final.
    expect(
      await clips.locator('video').evaluateAll((v) => v.map((e) => e.getAttribute('aria-label'))),
    ).toEqual(LABELS);
    for (const clip of await clips.all()) {
      const video = clip.locator('video');
      for (const name of ['muted', 'loop', 'playsinline', 'controls'])
        await expect(video).toHaveAttribute(name);
      await expect(video).not.toHaveAttribute('autoplay');
      await expect(video).toHaveAttribute('preload', 'none');
      const src = (await video.getAttribute('src')) ?? '';
      const poster = (await video.getAttribute('poster')) ?? '';
      expect(src).toMatch(/^\/_astro\/clip\d-[a-z0-9-]+\.[\w-]+\.mp4$/);
      expect(poster).toMatch(/^\/_astro\/clip\d-[a-z0-9-]+\.[\w-]+\.webp$/);
      const [movie, still] = await Promise.all([page.request.get(src), page.request.get(poster)]);
      expect(movie.status()).toBe(200);
      expect(movie.headers()['content-type']).toContain('video/mp4');
      expect(still.status()).toBe(200);
      expect(still.headers()['content-type']).toContain('image/webp');
      await expect(clip.locator('figcaption > span')).toHaveCount(2);
      await expect(clip.locator('figcaption > span').first()).toHaveAttribute('lang', 'zh-CN');
      await expect(clip.locator('figcaption > span').nth(1)).not.toHaveAttribute('lang');
    }
  });

  test('a clip plays while on screen, pauses off screen, and stays paused once the visitor pauses it', async ({
    page,
  }) => {
    await recordPlays(page);
    await isolate(page);
    await page.goto(POST);
    expect(await played(page)).toEqual([]);
    const first = page.locator('.post__body figure.pair-clip video').first();
    await first.scrollIntoViewIfNeeded();
    await expect.poll(() => played(page)).toEqual([LABELS[0]]);
    // A pause the visitor makes holds: scrolling away and back does not restart it.
    await first.evaluate((video: HTMLVideoElement) => video.dispatchEvent(new Event('pause')));
    await page.evaluate(() => window.scrollTo(0, 0));
    await first.scrollIntoViewIfNeeded();
    await page.evaluate(() => new Promise((done) => setTimeout(done, 400)));
    expect(await played(page)).toEqual([LABELS[0]]);
  });

  test('no clip plays under reduced motion', async ({ page }) => {
    await recordPlays(page);
    await isolate(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(POST);
    for (const video of await page.locator('.post__body figure.pair-clip video').all()) {
      await video.scrollIntoViewIfNeeded();
      await page.evaluate(() => new Promise((done) => setTimeout(done, 200)));
    }
    expect(await played(page)).toEqual([]);
  });

  test('the note: six pairs, the drawing after the opening pair, and the link to the post', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(`/notes/#${NOTE}`);
    const note = page.locator(`article.note[id="${NOTE}"]`);
    await expect(note.locator('h3')).toHaveText('Tuesday, December 8');
    const pairs = note.locator('.pair');
    await expect(pairs).toHaveCount(6);
    await expect(pairs.first().locator('.pair__zh strong')).toHaveText(
      '零成本搞定 M4 iMac 夜间黑屏静音挂机（附全本地 AI 克隆配音复盘视频）',
    );
    await expect(pairs.first().locator('.pair__en strong')).toHaveText(
      'Zero-Cost Headless Night Mode on M4 iMac (Plus a 100% Local AI Cloned-Voice Recap Video)',
    );
    expect(await note.innerText()).not.toContain('**');
    await expect(note.locator('.note__pairs > *').nth(1)).toHaveClass(/pair-picture/);
    await expect(note.locator('.pair-picture img')).toHaveAttribute(
      'alt',
      /^Line drawing, "Four Built-In Pieces"/,
    );
    await expect(note.locator('.pair-picture figcaption')).toHaveText(
      '四个 macOS 原生能力：防休眠保活、真·切断背光、无感静音与恢复、优雅退出',
    );
    await expect(pairs.nth(2).locator('.pair__en')).toContainText(
      'Instead of spending $23 on a third-party utility',
    );
    await expect(note.getByRole('link', { name: 'Read the full version' })).toHaveAttribute(
      'href',
      POST,
    );
    await page.goto('/blog/');
    await expect(
      page.locator(
        `section[aria-labelledby="daily-notes"] article.note--pairs[aria-labelledby="recent-day-${NOTE}"] .pair`,
      ),
    ).toHaveCount(6);
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`the post has no axe violations (${scheme})`, async ({ page }) => {
      await isolate(page);
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(POST);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
    });
  }
});
