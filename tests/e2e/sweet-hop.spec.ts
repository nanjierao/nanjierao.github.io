// Sweet Hop (D119): the game Jimmy built for his daughter, played on its build page and on /builds
// behind a click-to-play poster. Nothing is asked of the game's host (GitHub Pages) until the
// visitor presses play. The tests never reach that host: a stand-in page answers for it.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const GAME = 'https://jimmyraouf.github.io/sweet-hop/';
const EMBED = `${GAME}?embed=1`;
const REPO = 'https://github.com/JimmyRaoUF/sweet-hop';

/**
 * Only the local preview server answers, and a stand-in for the game's host; every request to
 * another site is recorded, and every one but the game's is refused.
 */
async function isolate(page: Page): Promise<string[]> {
  const outside: string[] = [];
  await page.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    const url = route.request().url();
    outside.push(url);
    if (url.startsWith(GAME))
      return route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: '<!doctype html><title>Stand-in</title><canvas id="gameCanvas"></canvas>',
      });
    return route.abort();
  });
  return outside;
}

async function axe(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`);
}

test.describe('the Sweet Hop build page (D119)', () => {
  test('tells the story and shows the poster, and asks the game’s host for nothing', async ({
    page,
  }) => {
    const outside = await isolate(page);
    await page.goto('/builds/sweet-hop/');
    await expect(page.locator('h1')).toHaveText('Sweet Hop: a 3D clay bakery contraption game');
    await expect(page.locator('.lede')).toHaveText(
      'I built this bakery contraption game for my four-year-old daughter before a long family road trip: no ads, no reading, no way to lose, and a Help button for when I’m driving and can’t reach back.',
    );
    // The poster: the game's first screen, served from this site, with what it shows.
    const poster = page.locator('.build-play .game-embed__poster');
    await expect(poster).toHaveAttribute('alt', /^The game’s first screen: a clay piglet/);
    expect(await poster.evaluate((img: HTMLImageElement) => new URL(img.currentSrc).host)).toBe(
      new URL(page.url()).host,
    );
    await expect(page.locator('iframe')).toHaveCount(0);
    const play = page.getByRole('link', { name: 'Play Sweet Hop here' });
    await expect(play).toHaveAttribute('href', GAME);
    await expect(play).toHaveAccessibleDescription(
      /^Pressing play loads 4\.45 MB from GitHub Pages/,
    );
    // The two buttons under the box, and what each opens.
    const fullscreen = page.getByRole('link', { name: 'Play fullscreen' });
    await expect(fullscreen).toHaveAttribute('href', GAME);
    await expect(fullscreen).toHaveAccessibleDescription(
      'Opens the game on its own page on GitHub Pages, at the size of your window.',
    );
    const github = page.getByRole('link', { name: 'View on GitHub' });
    await expect(github).toHaveAttribute('href', REPO);
    await expect(github).toHaveAttribute('id', 'build-code');
    // Open source since Jimmy added an MIT License to the repository (Dec 19, 2026).
    await expect(github).toHaveAccessibleDescription(
      'Open source under the MIT License: the Android app in Kotlin, and the web version in its docs folder.',
    );
    // The passport leads to the game and its source.
    const passport = page.getByRole('region', { name: 'Project passport' });
    await expect(passport.locator('dt')).toHaveText([
      'Question',
      'My role',
      'Years',
      'Status',
      'Evidence',
    ]);
    await expect(passport.locator('.passport__evidence a')).toHaveText(['Demo', 'Code']);
    await expect(passport.getByRole('link', { name: 'Demo' })).toHaveAttribute(
      'href',
      '#build-try-it',
    );
    // The full story, after the datasheet.
    for (const name of [
      'Datasheet',
      'Why I built it',
      'How it came together',
      'Designing for a four-year-old',
      'Guardrails for building with AI agents',
      'Next up: watching her play',
    ])
      await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
    await expect(page.locator('.prose ol').first().locator('li')).toHaveCount(5);
    // Words the case study used that facts.md holds back until Jimmy confirms them.
    const main = page.locator('main');
    await expect(main).not.toContainText(/96 ?dp|handcrafted|Families|user study/i);
    await expect(main).not.toContainText('—');
    expect(outside).toEqual([]);
  });

  test('loads the game in the same box only when play is pressed', async ({ page }) => {
    const outside = await isolate(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/builds/sweet-hop/');
    const stage = page.locator('.build-play .game-embed__stage');
    const before = await stage.boundingBox();
    await page.getByRole('link', { name: 'Play Sweet Hop here' }).click();
    const frame = stage.locator('iframe');
    await expect(frame).toHaveAttribute('src', EMBED);
    await expect(frame).toHaveAttribute('title', 'Sweet Hop, the game');
    await expect(frame).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin');
    await expect(frame).toHaveAttribute('allow', /autoplay/);
    await expect(page.frameLocator('.game-embed__frame').locator('#gameCanvas')).toBeAttached();
    // The box keeps its size and place, 16:9, so nothing on the page moves.
    const after = await stage.boundingBox();
    expect(after).toEqual(before);
    expect(Math.abs(after!.width / after!.height - 16 / 9)).toBeLessThan(0.02);
    expect(outside).toEqual([EMBED]);
  });

  test('opens from the keyboard, with the focus on the game', async ({ page }) => {
    await isolate(page);
    await page.goto('/builds/sweet-hop/');
    await page.getByRole('link', { name: 'Play Sweet Hop here' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.game-embed__frame')).toBeFocused();
    await expect(page.locator('.build-play game-embed')).toHaveAttribute('data-kbd', '');
  });

  test('is a plain link to the game without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    const outside = await isolate(page);
    await page.goto('/builds/sweet-hop/');
    await expect(page.getByRole('link', { name: 'Play Sweet Hop here' })).toHaveAttribute(
      'href',
      GAME,
    );
    await expect(page.locator('iframe')).toHaveCount(0);
    expect(outside).toEqual([]);
    await context.close();
  });

  test('fits a phone and a desktop, and the steps sit under the buttons', async ({ page }) => {
    const outside = await isolate(page);
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/builds/sweet-hop/');
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}`).toBe(
        width,
      );
      const box = await page.locator('.build-play .game-embed__stage').boundingBox();
      const buttons = await page.locator('.build-play__actions').boundingBox();
      const steps = await page.getByRole('list', { name: 'First time? Start here:' }).boundingBox();
      expect(buttons!.y, `${width}`).toBeGreaterThan(box!.y + box!.height);
      expect(steps!.y, `${width}`).toBeGreaterThan(buttons!.y + buttons!.height);
      // At a desktop's width the box is on the first screen.
      if (width === 1280) expect(box!.y + box!.height).toBeLessThan(900);
    }
    expect(outside).toEqual([]);
  });
});

test.describe('Sweet Hop on /builds (D119)', () => {
  test('has a card of its own where the game can be played', async ({ page }) => {
    const outside = await isolate(page);
    await page.goto('/builds/');
    const card = page.getByRole('region', { name: 'Sweet Hop: a 3D clay bakery contraption game' });
    await expect(card.locator('.featured-build__kicker')).toHaveText('Play it here, Dec 2026');
    await expect(card.locator('iframe')).toHaveCount(0);
    await expect(card.getByRole('link', { name: 'Play fullscreen' })).toHaveAttribute('href', GAME);
    await expect(card.getByRole('link', { name: 'View on GitHub' })).toHaveAttribute('href', REPO);
    await expect(card.getByRole('link', { name: 'Read the story of Sweet Hop' })).toHaveAttribute(
      'href',
      '/builds/sweet-hop/',
    );
    expect(outside).toEqual([]);
    await card.getByRole('link', { name: 'Play Sweet Hop here' }).click();
    await expect(card.locator('iframe')).toHaveAttribute('src', EMBED);
    // The list of builds still has it, after Lucky's Purple Adventure.
    const titles = (
      await page.locator('main .card-grid a[href^="/builds/"]').allTextContents()
    ).map((text) => text.trim());
    expect(titles.indexOf('Sweet Hop: a 3D clay bakery contraption game')).toBe(
      titles.indexOf("Lucky's Purple Adventure") + 1,
    );
  });

  for (const colorScheme of ['light', 'dark'] as const)
    test(`has no axe violations, before and after play (${colorScheme})`, async ({ page }) => {
      await isolate(page);
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      for (const path of ['/builds/sweet-hop/', '/builds/']) {
        await page.goto(path);
        expect(await axe(page), path).toEqual([]);
      }
      await page.getByRole('link', { name: 'Play Sweet Hop here' }).click();
      await expect(page.locator('iframe')).toHaveCount(1);
      expect(await axe(page), 'after play').toEqual([]);
    });
});
