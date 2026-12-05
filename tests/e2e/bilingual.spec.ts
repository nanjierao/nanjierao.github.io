// Chinese and English side by side (D98): a daily note in pairs and the blog post that tells it
// in full. Each pair is one row, Chinese on the left and English on the right; below 48rem the
// two stack, Chinese first. Tables and drawings span both columns. The layout tests run on the
// post and the note of whichever build this is: the real ones, or the synthetic ones
// (BLOG_FIXTURES=1, NOTES_FIXTURES=1). The tests of Jimmy's own words run on the real build only.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const REAL = { post: '/blog/2026-12-03-cli-ai-words/', note: '2026-12-03' };
const FIXTURE = { post: '/blog/2026-10-02-fixture-bilingual/', note: '2026-09-29' };

/** Only the local preview server answers; every other host is refused and recorded. */
async function isolate(page: Page): Promise<string[]> {
  const external: string[] = [];
  await page.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    external.push(new URL(route.request().url()).host);
    await route.abort();
  });
  return external;
}

/** The post in two languages that this build has. */
async function thePost(page: Page): Promise<typeof REAL> {
  for (const build of [REAL, FIXTURE])
    if ((await page.request.get(build.post)).status() === 200) return build;
  throw new Error('This build has no post in two languages');
}

/** Where each row's cells sit: side by side, or stacked. */
const rows = (pairs: Element[]) =>
  pairs.map((pair) => {
    const zh = pair.querySelector(':scope > .pair__zh')?.getBoundingClientRect();
    const en = pair.querySelector(':scope > .pair__en')?.getBoundingClientRect();
    return zh && en
      ? {
          zhLeft: zh.left,
          zhRight: zh.right,
          zhTop: zh.top,
          zhBottom: zh.bottom,
          enLeft: en.left,
          enTop: en.top,
          enWidth: en.width,
          zhWidth: zh.width,
        }
      : null;
  });

/** Chinese characters must sit inside lang="zh-CN", and Latin letters outside it (WCAG 3.1.2). */
const misLabelled = (blocks: Element[]) =>
  blocks.flatMap((block) => {
    const found: string[] = [];
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent ?? '';
      const lang = node.parentElement?.closest('[lang]')?.getAttribute('lang');
      if (/\p{Script=Han}/u.test(text) && lang !== 'zh-CN') found.push(`not Chinese: ${text}`);
      if (/[A-Za-z]/.test(text) && lang === 'zh-CN') found.push(`marked Chinese: ${text}`);
    }
    return found;
  });

test.describe('a post in Chinese and English, side by side (D98)', () => {
  test('puts each pair in one row, Chinese left and English right, and stacks them on a phone', async ({
    page,
  }) => {
    await isolate(page);
    const { post } = await thePost(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(post);
    const pairs = page.locator('.post__body .pair');
    const count = await pairs.count();
    expect(count).toBeGreaterThan(1);
    await expect(page.locator('.post__body .pair > .pair__zh[lang="zh-CN"]')).toHaveCount(count);
    await expect(page.locator('.post__body .pair > .pair__en')).toHaveCount(count);
    for (const row of await pairs.evaluateAll(rows)) {
      expect(row).not.toBeNull();
      // Side by side: the Chinese ends where the English begins, and they start level.
      expect(row!.zhRight).toBeLessThanOrEqual(row!.enLeft + 1);
      expect(Math.abs(row!.zhTop - row!.enTop)).toBeLessThanOrEqual(1);
      expect(Math.abs(row!.zhWidth - row!.enWidth)).toBeLessThanOrEqual(2);
    }
    // 48rem is the last width at which they stack.
    for (const width of [769, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      for (const row of await pairs.evaluateAll(rows))
        expect(row!.zhRight, `${width}px`).toBeLessThanOrEqual(row!.enLeft + 1);
    }
    for (const width of [768, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      for (const row of await pairs.evaluateAll(rows)) {
        // Stacked: the English under its Chinese, both from the same left edge.
        expect(row!.enTop, `${width}px`).toBeGreaterThanOrEqual(row!.zhBottom - 1);
        expect(Math.abs(row!.zhLeft - row!.enLeft), `${width}px`).toBeLessThanOrEqual(1);
      }
    }
  });

  test('never scrolls sideways; a wide table scrolls inside its own named frame', async ({
    page,
  }) => {
    await isolate(page);
    const { post } = await thePost(page);
    for (const width of [320, 390, 768, 769, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(post);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `${width}px`,
      ).toBeLessThanOrEqual(width);
    }
    await page.setViewportSize({ width: 390, height: 800 });
    const tables = page.locator('.post__body .pair-wide table');
    expect(await tables.count()).toBeGreaterThan(0);
    const frames = page.locator('.post__body .pair-wide .table-wrap');
    await expect(frames).toHaveCount(await tables.count());
    for (const frame of await frames.all()) {
      await expect(frame).toHaveAttribute('role', 'region');
      await expect(frame).toHaveAttribute('tabindex', '0');
      expect((await frame.getAttribute('aria-label'))?.length).toBeGreaterThan(3);
      // On a phone the table is wider than its frame, which scrolls and takes the keyboard.
      expect(await frame.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
      await frame.focus();
      await page.keyboard.press('ArrowRight');
      await expect.poll(() => frame.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    }
  });

  test('marks its Chinese as Chinese: the left column whole, and word by word elsewhere', async ({
    page,
  }) => {
    await isolate(page);
    const { post } = await thePost(page);
    await page.goto(post);
    expect(
      await page.locator('.post__body .pair__en, .post__body .pair-wide').evaluateAll(misLabelled),
    ).toEqual([]);
    // The English column quotes Chinese words somewhere, each in a span of its own.
    expect(await page.locator('.post__body .pair__en span[lang="zh-CN"]').count()).toBeGreaterThan(
      0,
    );
    await expect(page.locator('.post__header .post__title-zh')).toHaveAttribute('lang', 'zh-CN');
  });

  test('shows its drawings through the image pipeline, described in both languages, with nothing hidden in the files', async ({
    page,
  }) => {
    await isolate(page);
    const { post } = await thePost(page);
    await page.goto(post);
    const pictures = page.locator('.post__body .pair-picture');
    expect(await pictures.count()).toBeGreaterThan(0);
    for (const picture of await pictures.all()) {
      const img = picture.locator('img');
      const src = (await img.getAttribute('src'))!;
      expect(src).toMatch(/^\/_astro\/.+\.svg$/);
      expect((await img.getAttribute('alt'))?.length).toBeGreaterThan(10);
      await expect(picture.locator('figcaption[lang="zh-CN"]')).toHaveText(/\p{Script=Han}/u);
      // The file as served: a drawing only, with no metadata block, script or outside address.
      const svg = await (await page.request.get(src)).text();
      expect(svg).toMatch(/^<svg\b/);
      expect(svg).not.toMatch(/<metadata|c2pa|<script|<foreignObject|<image\b|href\s*=|@import/i);
      await img.scrollIntoViewIfNeeded();
      await expect
        .poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth))
        .toBeGreaterThan(0);
    }
  });

  test('names its languages and its daily note, and has no Zhihu link', async ({ page }) => {
    await isolate(page);
    const { post, note } = await thePost(page);
    await page.goto(post);
    await expect(page.locator('.post__header')).toContainText(
      'In Chinese and English, side by side',
    );
    await expect(page.locator('.post__header')).not.toContainText('In English:');
    await expect(page.getByRole('link', { name: 'Original on Zhihu' })).toHaveCount(0);
    await expect(page.locator('.post__footer')).toHaveCount(0);
    await expect(page.locator('.post__body')).not.toHaveAttribute('lang');
    // The note it tells in full, when this build has that note; the note links back.
    await page.goto('/notes/');
    const hasNote = (await page.locator(`article.note[id="${note}"]`).count()) > 0;
    await page.goto(post);
    const short = page.locator('.post__header a[href^="/notes/#"]');
    if (!hasNote) {
      await expect(short).toHaveCount(0);
      return;
    }
    await expect(short).toHaveAttribute('href', `/notes/#${note}`);
    await expect(short).toHaveText(/^The short version: daily note for \w+, \w+ \d+$/);
    await short.click();
    await expect(page).toHaveURL(new RegExp(`/notes/#${note}$`));
    const day = page.locator(`article.note[id="${note}"]`);
    await expect(day.locator('h3')).toBeInViewport();
    await day.getByRole('link', { name: 'Read the full version' }).click();
    await expect(page).toHaveURL(new RegExp(`${post}$`));
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`has no axe violations (${scheme})`, async ({ page }) => {
      await isolate(page);
      const { post } = await thePost(page);
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(post);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
    });
  }
});

test.describe('the note and the post of Dec 3, 2026, in Jimmy’s words (D98)', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(
      (await page.request.get(REAL.post)).status() !== 200,
      'The real build has this post; the fixture build does not',
    );
  });

  test('the note: five pairs, the drawing after the opening pair, and the link to the post', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(`/notes/#${REAL.note}`);
    const note = page.locator(`article.note[id="${REAL.note}"]`);
    await expect(note.locator('h3')).toHaveText('Thursday, December 3');
    const pairs = note.locator('.pair');
    await expect(pairs).toHaveCount(5);
    // The opening pair is bold, as he wrote it, and no asterisks show.
    await expect(pairs.first().locator('.pair__zh strong')).toHaveText(
      '今天我把 CLI 这三个英文词拆开看了看，发现「命令行界面」和 Command Line Interface 讲的不太是同一种关系。',
    );
    await expect(pairs.first().locator('.pair__en strong')).toHaveText(
      'Today I took the three words in CLI apart and found that the Chinese name and the English one describe slightly different relationships.',
    );
    expect(await note.innerText()).not.toContain('**');
    // The drawing comes right after the opening pair.
    await expect(note.locator('.note__pairs > *').nth(1)).toHaveClass(/pair-picture/);
    await expect(note.locator('.pair-picture img')).toHaveAttribute(
      'alt',
      /^Line drawing, "Command Line Interface, read two ways"\./,
    );
    await expect(note.locator('.pair-picture figcaption')).toHaveText('命令行界面的两种读法');
    // His words, kept: quotes, apostrophes and the Chinese words the English quotes.
    await expect(pairs.nth(2).locator('.pair__en')).toContainText(
      '"Command" comes from Latin mandare, usually read as "hand" plus "give": you put a job into someone\'s hands.',
    );
    await expect(pairs.nth(2).locator('.pair__en span[lang="zh-CN"]')).toHaveText([
      '令',
      '界',
      '界面',
      '介面',
      '介',
    ]);
    await expect(pairs.nth(4).locator('.pair__zh')).toHaveText('我的感受，历史真的是螺旋上升的。');
    await expect(pairs.nth(4).locator('.pair__en')).toHaveText(
      'How I feel: history really does move in an upward spiral.',
    );
    await expect(note.getByRole('link', { name: 'Read the full version' })).toHaveAttribute(
      'href',
      REAL.post,
    );
    // The same day on /blog/, drawn by the same component; later notes in pairs sit beside it.
    await page.goto('/blog/');
    await expect(
      page.locator(
        `section[aria-labelledby="daily-notes"] article.note--pairs[aria-labelledby="recent-day-${REAL.note}"] .pair`,
      ),
    ).toHaveCount(5);
  });

  test('the post: its titles, thirteen pairs, two tables, three drawings and seven sources', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(REAL.post);
    await expect(page.locator('h1')).toHaveText('What CLI and a few AI words turn into in Chinese');
    await expect(page.locator('.post__header .post__title-zh')).toHaveText(
      'CLI 和几个 AI 词，在中文里换了什么味道',
    );
    await expect(page.locator('.post__header time')).toHaveAttribute('datetime', '2026-12-03');
    await expect(page.locator('.post__header .tag-list li')).toHaveText(['language', 'HCI', 'AI']);
    const body = page.locator('.post__body');
    await expect(body.locator('.pair')).toHaveCount(13);
    await expect(body.locator('.pair').first().locator('.pair__zh')).toContainText(
      '我每天大部分时间泡在命令行里。',
    );
    await expect(body.locator('.pair').first().locator('.pair__en')).toContainText(
      'I spend most of my day in a command line.',
    );
    await expect(body.locator('.pair-picture')).toHaveCount(3);
    const frames = body.locator('.table-wrap');
    await expect(frames).toHaveCount(2);
    await expect(frames.first()).toHaveAttribute('aria-label', 'CLI, word by word');
    await expect(frames.nth(1)).toHaveAttribute('aria-label', 'Prompt, agent and token');
    await expect(frames.first().locator('tbody tr')).toHaveCount(3);
    await expect(frames.nth(1).locator('tbody tr')).toHaveCount(3);
    // The DOS prompt keeps its backslash.
    await expect(frames.nth(1)).toContainText('C:\\>');
    // The sources: a heading in each language, then the list with each address as its link.
    await expect(body.locator('.pair h2')).toHaveText(['参考来源', 'Sources']);
    const sources = body.locator('.pair-wide').last().locator('li a');
    await expect(sources).toHaveCount(7);
    for (const link of await sources.all())
      expect(decodeURI((await link.getAttribute('href'))!)).toBe(await link.innerText());
    await expect(sources.first()).toHaveAttribute(
      'href',
      'https://en.wikipedia.org/wiki/Daemon_(computing)',
    );
    // Nothing about a job search (facts.md §15), and no em dash.
    const text = await page.locator('main').innerText();
    expect(text).not.toMatch(/résumé|resume|cover letter|简历|求职/i);
    expect(text).not.toContain('\u2014');
    expect(text).not.toContain('**');
  });

  test('the feed and the home page lead to the post', async ({ page, request }) => {
    await isolate(page);
    const feed = await (await request.get('/rss.xml')).text();
    expect(feed).toContain('<title>What CLI and a few AI words turn into in Chinese</title>');
    expect(feed).toContain(`https://nanjierao.github.io${REAL.post}`);
    await page.goto('/blog/');
    await page
      .locator('section[aria-labelledby="posts"]')
      .getByRole('link', { name: 'What CLI and a few AI words turn into in Chinese' })
      .click();
    await expect(page).toHaveURL(new RegExp(`${REAL.post}$`));
  });
});

test.describe('the synthetic note and post in two languages (fixture builds)', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(
      (await page.request.get(FIXTURE.post)).status() !== 200,
      'Build with BLOG_FIXTURES=1 and NOTES_FIXTURES=1 to test the synthetic pages',
    );
  });

  test('keep a backslash, wrap a long address, and mark a quoted Chinese word', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(FIXTURE.post);
    await expect(page.locator('h1')).toHaveText('Test post: Chinese and English side by side');
    await expect(page.locator('.post__body .table-wrap')).toContainText('C:\\>');
    await expect(page.locator('.post__body .pair__en span[lang="zh-CN"]').first()).toHaveText(
      '一个中文词',
    );
    await page.goto('/notes/');
    const note = page.locator(`article.note[id="${FIXTURE.note}"]`);
    test.skip((await note.count()) === 0, 'Build with NOTES_FIXTURES=1 too');
    await expect(note.locator('.pair')).toHaveCount(3);
    await expect(note.locator('.pair').first().locator('.pair__en strong')).toHaveText(
      'Test note: an opening sentence for the two-column layout, with a Chinese word, 版式, in it.',
    );
    await expect(
      note.locator('.pair').first().locator('.pair__en strong span[lang="zh-CN"]'),
    ).toHaveText('版式');
    await expect(note.getByRole('link', { name: 'Read the full version' })).toHaveAttribute(
      'href',
      FIXTURE.post,
    );
    // A note in pairs takes the page's width; a note of items keeps the reading measure.
    await page.setViewportSize({ width: 1280, height: 900 });
    const width = (id: string) =>
      page.locator(`article.note[id="${id}"]`).evaluate((el) => el.getBoundingClientRect().width);
    expect(await width(FIXTURE.note)).toBeGreaterThan((await width('2026-10-01')) + 100);
  });
});
