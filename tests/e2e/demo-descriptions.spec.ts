// What the site says about its demos, against the production build (Jimmy, Dec 11, 2026:
// "改掉对不上的说明", and "把第一次交互提前 - 这个也需要更多的引导"): the footer's "Try it" link on
// every page, /privacy's entries for every demo the site links, the newcomer's first steps under
// LociVision's "Try it" and the plain summary that opens the spatial reading's page. Each in light
// and dark, at a phone's width and a desktop's, with axe; no page asks another site for anything.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Keep every test offline (only the local preview server answers), and record every request a
 * page makes to another site, so a test can check that there were none.
 */
async function isolate(page: Page): Promise<string[]> {
  const outside: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!/^(https?:\/\/localhost[:/]|data:|blob:|about:)/.test(url)) outside.push(url);
  });
  await page.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.abort());
  return outside;
}

async function axe(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`);
}

test.describe('the footer', () => {
  test('links the "Try it" hub beside the Daily notes on every page, and fits 320 px', async ({
    page,
  }) => {
    const outside = await isolate(page);
    await page.setViewportSize({ width: 320, height: 800 });
    for (const path of ['/', '/builds/', '/builds/locivision/', '/privacy/', '/notes/', '/try/']) {
      await page.goto(path);
      const links = page.getByRole('list', { name: 'Site' }).getByRole('link');
      await expect(links, path).toHaveText([
        'Daily notes',
        'Try it',
        'Privacy',
        'Credits',
        'Blog RSS',
      ]);
      await expect(links.nth(1)).toHaveAttribute('href', '/try/');
      // A target of 24 px or more, and no sideways scroll.
      const box = await links.nth(1).boundingBox();
      expect(box!.height, path).toBeGreaterThanOrEqual(24);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(320);
      // At 320 px the five links take two rows (Blog RSS wraps); every link stays whole.
      for (const link of await links.all())
        expect(await link.evaluate((el) => el.getClientRects().length), path).toBe(1);
    }
    // The home page refreshes its GitHub activity from GitHub's public API, as /privacy says
    // (D40); nothing else leaves.
    expect(outside.filter((url) => !url.startsWith('https://api.github.com/'))).toEqual([]);
  });
});

test.describe('/privacy', () => {
  test('names every host a demo reaches, and what a visitor’s input does there', async ({
    page,
  }) => {
    const outside = await isolate(page);
    await page.goto('/privacy/');
    const items = page.locator('main h2:has-text("What third parties see") + ul > li');
    await expect(items.locator('strong')).toHaveText([
      'GitHub Pages',
      'GitHub activity',
      'Videos',
      'Translation',
      'The CS-UDT demo',
      'LociVision and the spatial reading',
      'Lucky’s Purple Adventure',
      'Sweet Hop',
      'Which baseline?',
    ]);
    const csudt = items.nth(4);
    await expect(csudt).toContainText(
      'loads its map software and its QR-code library from this site',
    );
    await expect(csudt).toContainText('OpenStreetMap (tile.openstreetmap.org)');
    await expect(csudt).toContainText('Nothing you enter leaves your browser');
    const worker = items.nth(5);
    await expect(worker).toContainText('(locivision-demo.raon-3fc.workers.dev)');
    await expect(worker).toContainText(
      'after a notice, the photo goes through the Worker to Claude’s API',
    );
    await expect(worker).toContainText('The Worker keeps no photos and no readings');
    await expect(worker.getByRole('link')).toHaveText(['LociVision', 'the spatial reading']);
    const game = items.nth(6);
    await expect(game).toContainText('Its host and Google Fonts see your address when it loads');
    await expect(game).toContainText(
      'the game sends the text of each line to its own server to be spoken',
    );
    await expect(game).toContainText(
      'its host sets a cookie of its own, GAESA, which lasts 30 days',
    );
    await expect(game).toContainText(
      'The voice is on each time the game opens, even if you turned it off',
    );
    await expect(game.getByRole('link')).toHaveAttribute('href', '/builds/lucky-purple-adventure/');
    // D119: the game played on its build page behind a poster from this site.
    const sweet = items.nth(7);
    await expect(sweet).toContainText('(jimmyraouf.github.io)');
    await expect(sweet).toContainText('the game itself loads only when you press play there');
    await expect(sweet).toContainText(
      'The game sets no cookies, keeps nothing in your browser and sends nothing back',
    );
    await expect(sweet.getByRole('link')).toHaveAttribute('href', '/builds/sweet-hop/');
    // D120: the public-data audit, linked from its build page.
    const baseline = items.nth(8);
    await expect(baseline).toContainText('(jimmyraouf.github.io); this site only links it');
    await expect(baseline).toContainText(
      'The page sets no cookies, keeps nothing in your browser and asks no other site for anything',
    );
    await expect(baseline.getByRole('link')).toHaveAttribute('href', '/builds/which-baseline/');
    // The page names hosts in words and links none of the demos' hosts.
    await expect(
      page.locator(
        'main a[href*="workers.dev"], main a[href*="ai.studio"], main a[href*="jimmyraouf.github.io"]',
      ),
    ).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText(/unpkg|cdnjs/);
    await expect(page.locator('main')).not.toContainText(/one-time notice|asks once/);
    expect(outside).toEqual([]);
  });
});

test.describe('LociVision’s first steps and the spatial reading’s plain summary', () => {
  test('sit under the button and at the top of the page, on a phone and a desktop', async ({
    page,
  }) => {
    const outside = await isolate(page);
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/builds/locivision/');
      const button = page.locator('#build-try-it .button--primary');
      const steps = page.getByRole('list', { name: 'First time? Start here:' });
      await expect(steps.locator('li')).toHaveCount(3);
      const [b, s] = [await button.boundingBox(), await steps.boundingBox()];
      // Below the button, before the passport, and numbered.
      expect(s!.y, `${width}`).toBeGreaterThan(b!.y + b!.height);
      expect(await steps.evaluate((el) => el.tagName), `${width}`).toBe('OL');
      expect(
        await page.evaluate(
          () =>
            document
              .querySelector('.build-start')!
              .compareDocumentPosition(document.querySelector('.passport')!) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      ).toBeTruthy();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await page.goto('/builds/fengshui-hci/');
      await expect(page.locator('.lede')).toHaveText(
        /^Claude looks at a room photo and writes cards about parts of it\./,
      );
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    expect(outside).toEqual([]);
  });
});

test.describe('axe', () => {
  for (const colorScheme of ['light', 'dark'] as const)
    test(`no violations on the pages these words are on (${colorScheme})`, async ({ page }) => {
      const outside = await isolate(page);
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      for (const path of [
        '/try/',
        '/privacy/',
        '/builds/locivision/',
        '/builds/fengshui-hci/',
        '/builds/?view=table',
      ]) {
        await page.goto(path);
        expect(await axe(page), path).toEqual([]);
      }
      expect(outside).toEqual([]);
    });
});
