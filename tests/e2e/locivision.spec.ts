// LociVision (D92): its build page, and the demo served unchanged from /demos/locivision/. The
// demo runs the app's backend in the browser (Pyodide in a Web Worker) on a made-up home: it
// must open from the site's own build, with no request to another host, show its banner and the
// floor plan, and keep the home page free of it.
import { expect, test, type Page } from '@playwright/test';

/** Only the local preview server answers; every other host is refused and recorded. */
async function isolate(page: Page): Promise<string[]> {
  const external: string[] = [];
  await page.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    external.push(new URL(route.request().url()).host);
    await route.abort();
  });
  return external;
}

test.describe('the LociVision build page (D92)', () => {
  test('says what it is, with "Try it" to the demo and what opening it loads', async ({ page }) => {
    await page.goto('/builds/locivision/');
    await expect(page.locator('h1')).toHaveText('LociVision');
    await expect(page.locator('.lede')).toHaveText(
      'LociVision is a home memory for where things are. Pins on a floor plan keep dated photo layers; Claude reads each photo and proposes what is there, and nothing is saved until the owner confirms.',
    );
    const tryIt = page.getByRole('link', { name: 'Try it' });
    await expect(tryIt).toHaveAttribute('href', '/demos/locivision/');
    await expect(tryIt).toHaveAccessibleDescription(
      'Opens a made-up home. The first visit downloads about 20 MB; it runs entirely in your browser.',
    );
    const rows = page.locator('.datasheet');
    await expect(rows.locator('dt')).toHaveText([
      'Built with',
      'Stack',
      'Status',
      'Demo',
      'Privacy',
    ]);
    await expect(rows.locator('dd')).toHaveText([
      'Claude Code',
      'FastAPI and React (in the demo, the backend runs in your browser via Pyodide)',
      'System built; evaluation not started',
      'In the demo, the photo answers are fixed samples for placeholder photos, and Claude is not called',
      'The demo uses a made-up home. Anything you change stays in your browser, and nothing is sent to a server',
    ]);
    // Nothing points at the private source or its account's repositories.
    for (const href of await page
      .locator('a')
      .evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href))) {
      expect(href).not.toMatch(/github\.com\/JimmyRaoUF\/(?!$)/i);
    }
  });

  test('is second on /builds, after CS-UDT', async ({ page }) => {
    await page.goto('/builds/');
    const links = page.locator('main a[href^="/builds/"]');
    const hrefs = await links.evaluateAll((all) =>
      all.map((link) => link.getAttribute('href')).filter((href) => href !== '/builds/'),
    );
    const firstSeen = [...new Set(hrefs)];
    expect(firstSeen.slice(0, 2)).toEqual(['/builds/cs-udt/', '/builds/locivision/']);
  });

  test('the home page neither links nor loads the demo', async ({ page }) => {
    const requested: string[] = [];
    page.on('request', (request) => requested.push(new URL(request.url()).pathname));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    expect(requested.filter((path) => path.startsWith('/demos/locivision/'))).toEqual([]);
    expect(await page.content()).not.toContain('/demos/locivision/');
  });
});

test.describe('the LociVision demo (D92)', () => {
  // The first visit loads Pyodide and the packages (about 20 MB) from the preview server.
  test.setTimeout(180_000);

  test('opens from the build: its banner, then the floor plan, with no other host', async ({
    page,
  }) => {
    const external = await isolate(page);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto('/demos/locivision/');
    const banner = page.getByTestId('demo-banner');
    await expect(banner).toBeVisible();
    // The app picks Chinese or English; the banner says the same in either.
    await expect(banner).toContainText(/Demo: a made-up home|演示版：一个虚构的家/);
    // Ready once the backend answers: the reset button is enabled and the plan is drawn.
    await expect(page.getByTestId('demo-reset')).toBeEnabled({ timeout: 150_000 });
    await expect(page.getByTestId('canvas-svg')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-testid^="zone-"]').first()).toBeVisible();
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
  });
});
