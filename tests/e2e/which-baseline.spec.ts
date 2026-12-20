// "Which baseline? A Florida FAST reading audit" (D120): its build page links the comparison on
// GitHub Pages and its repository, and /cv names it among the selected builds. The tests never
// reach GitHub Pages.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const LIVE = 'https://jimmyraouf.github.io/which-baseline/';
const REPO = 'https://github.com/JimmyRaoUF/which-baseline';

/** Only the local preview server answers; every other host is refused and recorded. */
async function isolate(page: Page): Promise<string[]> {
  const outside: string[] = [];
  await page.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    outside.push(route.request().url());
    await route.abort();
  });
  return outside;
}

test.describe('the Which baseline? build page (D120)', () => {
  test('asks its question, links the comparison and the code, and claims no cause', async ({
    page,
  }) => {
    const outside = await isolate(page);
    await page.goto('/builds/which-baseline/');
    await expect(page.locator('h1')).toHaveText('Which baseline? A Florida FAST reading audit');
    // The page's own button (the footer has a "Try it" link to /try/ too).
    const tryIt = page.locator('#build-try-it .button--primary');
    await expect(tryIt).toHaveText('Try it');
    await expect(tryIt).toHaveAttribute('href', LIVE);
    await expect(tryIt).toHaveClass(/button--primary/);
    await expect(tryIt).toHaveAccessibleDescription(
      'Opens the comparison on GitHub Pages. It asks no other site for anything and keeps nothing in your browser.',
    );
    const github = page.getByRole('link', { name: 'View on GitHub' });
    await expect(github).toHaveAttribute('href', REPO);
    await expect(github).toHaveAccessibleDescription(/^Open source under the MIT License/);
    const passport = page.getByRole('region', { name: 'Project passport' });
    await expect(passport.locator('dt')).toHaveText([
      'Question',
      'My role',
      'Years',
      'Status',
      'Evidence',
    ]);
    await expect(passport.locator('dd').first()).toHaveText(
      'Did Florida’s fourth-grade reading rate fall?',
    );
    await expect(passport.locator('.passport__evidence a')).toHaveText(['Demo', 'Code']);
    await expect(page.locator('.datasheet dt')).toHaveText([
      'Data',
      'Finding',
      'Districts',
      'Checks',
      'Built with',
      'Evaluation set',
    ]);
    await expect(page.getByRole('heading', { name: 'What it refuses to do' })).toBeVisible();
    await expect(page.locator('main')).toContainText('it cannot say which children improved');
    await expect(page.locator('main')).not.toContainText('—');
    expect(outside).toEqual([]);
  });

  test('is on /builds after Sweet Hop, and among the selected builds on /cv', async ({ page }) => {
    await isolate(page);
    await page.goto('/builds/');
    const titles = (
      await page.locator('main .card-grid a[href^="/builds/"]').allTextContents()
    ).map((text) => text.trim());
    expect(titles.indexOf('Which baseline? A Florida FAST reading audit')).toBe(
      titles.indexOf('Sweet Hop: a 3D clay bakery contraption game') + 1,
    );
    await page.goto('/cv/');
    const builds = page.getByRole('region', { name: 'Selected builds' });
    await expect(
      builds.getByRole('link', { name: 'Which baseline? A Florida FAST reading audit' }),
    ).toHaveAttribute('href', '/builds/which-baseline/');
  });

  for (const colorScheme of ['light', 'dark'] as const)
    test(`has no axe violations (${colorScheme})`, async ({ page }) => {
      await isolate(page);
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto('/builds/which-baseline/');
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      expect(results.violations.map((v) => v.id)).toEqual([]);
    });
});
