// LociVision (D92): its build page, and the demo served unchanged from /demos/locivision/. The
// demo runs the app's backend in the browser (Pyodide in a Web Worker) on a made-up home: it
// must open from the site's own build, with no request to another host, show its banner and the
// floor plan, and keep the home page free of it.
import { expect, test, type Page } from '@playwright/test';

/** The live version Jimmy runs on a Cloudflare Worker (D93). */
const LIVE = 'https://locivision-demo.raon-3fc.workers.dev';
/** His public repository of the AWS backend (D100). The app's main source stays private. */
const AWS_BACKEND = 'https://github.com/JimmyRaoUF/locivision-aws-bedrock';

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
    // The year Jimmy gave on Dec 1, 2026 (facts.md §7).
    await expect(page.locator('h1 + p.muted')).toHaveText('2026');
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
      'FastAPI and React (in the demo on this site, the backend runs in your browser via Pyodide)',
      'System built; evaluation not started',
      'In the demo on this site, the photo answers are fixed samples for placeholder photos, and Claude is not called',
      'Both demos use a made-up home. In the demo on this site, anything you change stays in your browser, and nothing is sent to a server. The live version sends the photos you analyze to a Cloudflare Worker and to Claude. The Worker stores no photos, only a hashed count per IP address for the hourly limit, kept for an hour. Anthropic does not train its models on these photos, and by default it deletes them within 30 days',
    ]);
    // D93: the live version Jimmy runs, second to the demo on this site, in his words.
    const live = page.getByRole('link', { name: 'Try the live version' });
    await expect(live).toHaveAttribute('href', LIVE);
    await expect(live).toHaveAccessibleDescription(
      'The live version calls claude-sonnet-5-5 through a Cloudflare Worker to extract the items in each photo of the made-up home, with Set-of-Mark coordinates and stacking relations. It allows 10 photo analyses per hour per IP address, then falls back to mock drafts on its own.',
    );
    // D100: his public repository of the AWS backend, third, with one sentence from his words.
    const code = page.getByRole('link', { name: 'AWS Enterprise Backend (Code & Kiro Specs)' });
    await expect(code).toHaveAttribute('href', AWS_BACKEND);
    await expect(code).toHaveAccessibleDescription(
      'Beside the browser and edge demos, LociVision has an enterprise backend built with Python FastAPI, Amazon Bedrock (Claude Sonnet 4.6), Bedrock Guardrails for personal data (PII), CloudWatch observability and Qdrant vector search, on synthetic demo data only.',
    );
    const buttons = page.locator('.build-demo a');
    await expect(buttons).toHaveText([
      'Try it',
      'Try the live version',
      'AWS Enterprise Backend (Code & Kiro Specs)',
    ]);
    await expect(buttons.first()).toHaveClass(/button--primary/);
    await expect(buttons.nth(1)).not.toHaveClass(/button--primary/);
    await expect(buttons.nth(2)).not.toHaveClass(/button--primary/);
    // Plain words: no em dash in what the page says about either demo.
    await expect(page.locator('main')).not.toContainText('\u2014');
    // Nothing points at the private source: of the account's repositories, only the public AWS
    // backend (D100) is linked, once.
    const hrefs = await page
      .locator('a')
      .evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href));
    for (const href of hrefs) {
      if (href === AWS_BACKEND) continue;
      expect(href).not.toMatch(/github\.com\/JimmyRaoUF\/(?!$)/i);
    }
    expect(hrefs.filter((href) => href === AWS_BACKEND)).toHaveLength(1);
  });

  test('carries the AI, sensing and web marks on /builds, and no other (D93)', async ({ page }) => {
    await page.goto('/builds/');
    const areas = (await page.locator('.matrix thead th.matrix__area').allTextContents()).map(
      (text) => text.trim(),
    );
    const row = page
      .locator('.matrix tbody tr')
      .filter({ has: page.getByRole('link', { name: 'LociVision' }) });
    await expect(row).toHaveCount(1);
    const marked: string[] = [];
    for (const [index, area] of areas.entries()) {
      if ((await row.locator('td').nth(index).innerText()).trim() === 'yes') marked.push(area);
    }
    expect(marked).toEqual(['AI and LLMs', 'Sensing and tracking', 'Web and dashboards']);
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

  test('opens Recent on the home page, with its page and the live version, never the demo files (D93)', async ({
    page,
  }) => {
    const requested: string[] = [];
    page.on('request', (request) => requested.push(new URL(request.url()).href));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const first = page.locator('.news__item').first();
    await expect(first.locator('time')).toHaveAttribute('datetime', '2026-11-30');
    await expect(first.locator('.news__text')).toHaveText(
      'Put LociVision online, a home memory for where things are: try a made-up home in your browser, or the live version, where Claude reads the photos you send. LociVision · Live version',
    );
    await expect(first.getByRole('link', { name: 'LociVision' })).toHaveAttribute(
      'href',
      '/builds/locivision/',
    );
    await expect(first.getByRole('link', { name: 'Live version' })).toHaveAttribute('href', LIVE);
    await expect(first).not.toContainText('\u2014');
    // The home page links the live version but loads nothing from it, nor the demo's files.
    expect(requested.filter((url) => url.includes('/demos/locivision/'))).toEqual([]);
    expect(requested.filter((url) => url.startsWith(LIVE))).toEqual([]);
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
