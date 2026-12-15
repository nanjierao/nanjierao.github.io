// Lucky's Purple Adventure (D96): the game Jimmy built for his daughter, on its build page with
// his story. The game runs on Google AI Studio's hosting; the tests never reach it.
import { expect, test, type Page } from '@playwright/test';

const GAME = 'https://lucky-s-purple-adventure.ai.studio';

/** Only the local preview server answers; every other host is refused and recorded. */
async function isolate(page: Page): Promise<string[]> {
  const external: string[] = [];
  await page.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    external.push(new URL(route.request().url()).host);
    await route.abort();
  });
  return external;
}

test.describe("the Lucky's Purple Adventure build page (D96)", () => {
  test('says what the game is, links it, and tells why it was made, in his words', async ({
    page,
  }) => {
    const external = await isolate(page);
    await page.goto('/builds/lucky-purple-adventure/');
    await expect(page.locator('h1')).toHaveText("Lucky's Purple Adventure");
    await expect(page.locator('.lede')).toHaveText(
      'A small game I built in Google AI Studio with Gemini so my young daughter could rehearse joining play, taking turns and being okay on her own.',
    );
    const play = page.getByRole('link', { name: 'Play the game' });
    await expect(play).toHaveAttribute('href', GAME);
    // D101: a build's demo is its page's primary button, now that no demo is served from here.
    await expect(play).toHaveClass(/button--primary/);
    await expect(play).toHaveAccessibleDescription(
      'Opens the game on Google AI Studio, where it is hosted. It loads its fonts from Google.',
    );
    // D111: the passport has the date; the game is its one item of evidence.
    const passport = page.getByRole('region', { name: 'Project passport' });
    await expect(passport.locator('dt')).toHaveText(['Years', 'Evidence']);
    await expect(passport.locator('dd').first()).toHaveText('Dec 2, 2026');
    await expect(passport.locator('.passport__evidence a')).toHaveText(['Demo']);
    const rows = page.locator('.datasheet');
    await expect(rows.locator('dt')).toHaveText(['Built with', 'Art', 'Scenes', 'Voice']);
    await expect(rows.locator('dd').first()).toHaveText(
      'Google AI Studio (Gemini), on Dec 2, 2026',
    );
    await expect(page.getByRole('heading', { name: 'Why I made it' })).toBeVisible();
    await expect(page.locator('.prose p')).toHaveText([
      'My young daughter was finding it hard to make friends at preschool. At home we play with her and say yes to almost everything, so group play at school felt different.',
      'I built this game so she could rehearse joining play, taking turns and being okay on her own, in a playful way. She can play through three scenes: joining a group of girls, playing with boys at an outdoor playground while staying safe, and playing happily alone.',
    ]);
    // No photo on the page, and no em dash in its words.
    await expect(page.locator('main img')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('—');
    expect(external).toEqual([]);
  });

  test('is third on /builds, after CS-UDT and LociVision', async ({ page }) => {
    await isolate(page);
    await page.goto('/builds/');
    const titles = await page.locator('main .card-grid a[href^="/builds/"]').allTextContents();
    const order = titles
      .map((text) => text.trim())
      .filter((text) => /CS-UDT|LociVision|Lucky/.test(text));
    expect(order.slice(0, 3)).toEqual([
      expect.stringContaining('CS-UDT'),
      expect.stringContaining('LociVision'),
      expect.stringContaining("Lucky's Purple Adventure"),
    ]);
  });
});
