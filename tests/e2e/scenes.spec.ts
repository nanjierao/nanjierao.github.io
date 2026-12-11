// The sketch scenes since Dec 11, 2026 (Jimmy: "让结果跟着访客变", results that follow the visitor;
// "把第一次交互提前 ... 需要更多的引导", the first interaction earlier, with more guidance). What the
// scenes did before is tested in tests/e2e/site.spec.ts; this file covers what changed: the line
// over the tiles, "Skip drawing", the guesses and the sorting that come before the study's
// answer, the visitor's counts beside the study's, the garage's word on the "work gloves", the
// room every one of those lines keeps from the start, "Next scene", the tick on a done scene's
// tile, the address that follows the open scene, a tile tap on a phone, a sample answer made the
// visitor's own, the page without JavaScript, and axe in every new state.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { CONTROLS, SCENES, type ChooseTask, type SceneId } from '../../src/data/sketch-scenes.ts';

const SK = '#scenes .sk';
const scene = (page: Page, id: string) => page.locator(`${SK} [data-scene="${id}"]`);
const tab = (page: Page, id: string) => page.locator(`${SK} [data-scene-button="${id}"]`);
/** The answer to a guess that the scene shows, and the outcome of the option picked. */
const verdict = (scope: Locator) => scope.locator('.sk__verdict .sk__when:visible');
const outcome = (scope: Locator) => scope.locator('.sk__status .sk__when:visible');
const heightOf = (scope: Locator) =>
  scope.evaluate((el) => Math.round(el.getBoundingClientRect().height * 10) / 10);
/** Strokes of a drawing that are not fully drawn, by what the browser renders. */
const undrawn = (scope: Locator) =>
  scope
    .locator('.sk__ink')
    .evaluateAll(
      (paths) => paths.filter((p) => parseFloat(getComputedStyle(p).strokeDashoffset) > 0).length,
    );
/** The kinds or options whose parts the drawing shows, by what the browser renders. */
const pictured = (scope: Locator) =>
  scope.locator('svg [data-part^="pick-"]').evaluateAll((parts) =>
    [
      ...new Set(
        parts
          .filter((part) => {
            const style = getComputedStyle(part);
            return style.visibility !== 'hidden' && style.opacity !== '0';
          })
          .map((part) => part.getAttribute('data-part')),
      ),
    ].sort(),
  );
const data = (id: SceneId) => SCENES.find((item) => item.id === id)!;
const guessOf = (id: SceneId) => (data(id).task as ChooseTask).guess!;

async function isolate(page: Page): Promise<void> {
  await page.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.abort());
}

/** A page with motion reduced: scenes open finished, and the steps are the visitor's. */
async function openStill(page: Page, path = '/scenes/') {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await isolate(page);
  await page.goto(path);
  await page.locator(SK).scrollIntoViewIfNeeded();
}

/** Opens a scene by its tile and waits until its step is the visitor's. */
async function open(page: Page, id: string) {
  await tab(page, id).click();
  await expect(scene(page, id)).toHaveAttribute('data-state', 'ready');
}

/** Records every line the live region is given from now on. */
async function listen(page: Page) {
  await page.locator(`${SK} [data-live]`).evaluate((el) => {
    const said: string[] = [];
    (window as unknown as { said: string[] }).said = said;
    new MutationObserver(() => {
      if (el.textContent) said.push(el.textContent);
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });
  return () => page.evaluate(() => (window as unknown as { said: string[] }).said.join(' | '));
}

test.describe('sketch scenes: guidance and the first interaction (Dec 11, 2026)', () => {
  test('a line over the tiles says what happens, and "Skip drawing" ends a drawing without answering', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/scenes/');
    await expect(page.locator(`${SK} .sk__guide`)).toHaveText(
      `${CONTROLS.pick}: ${CONTROLS.guide}`,
    );
    // The guide is right above the tiles, and names them.
    await expect(
      page.getByRole('group', { name: 'Pick a scene', exact: true }).getByRole('button'),
    ).toHaveCount(11);
    const tracker = scene(page, 'tracker');
    await expect(tracker).toHaveAttribute('data-state', 'playing');
    // One "Skip drawing" shows: in the panel on a wide screen, in the row of Replay and Show all
    // in one column.
    const skip = page.locator(`${SK} [data-skip]:visible`);
    await expect(skip).toHaveCount(1);
    await expect(skip).toHaveText('Skip drawing');
    const wide = (page.viewportSize()?.width ?? 0) >= 992;
    expect(await skip.evaluate((el) => Boolean(el.closest('.sk__panel')))).toBe(wide);
    // Where the step's prompt comes: the prompt is not shown yet, and nothing moves when it is.
    await expect(tracker.locator('.sk__prompt')).toHaveCSS('visibility', 'hidden');
    const before = await heightOf(tracker);
    const said = await listen(page);
    await skip.click();
    await expect(tracker).toHaveAttribute('data-state', 'ready');
    expect(await undrawn(tracker)).toBe(0);
    await expect(skip).toHaveCount(0);
    await expect(tracker.locator('.sk__prompt')).toBeVisible();
    // The step is still the visitor's: no sample answer, no results, no note about samples.
    await expect(tracker.locator('input:checked')).toHaveCount(0);
    await expect(tracker.locator('.sk__results')).toBeHidden();
    await expect(tracker.locator('.sk__sample-note')).toBeHidden();
    await expect(tracker.locator('.sk__after .sk__locked')).toBeVisible();
    expect(await heightOf(tracker)).toBe(before);
    await expect.poll(said).toContain('Your turn. You are the learner. Answer the pop-up.');

    // From the keyboard, the step's first control takes the focus once the drawing ends.
    await tab(page, 'dorm').click();
    const dorm = scene(page, 'dorm');
    await expect(dorm).toHaveAttribute('data-state', 'playing');
    await page.locator(`${SK} [data-skip]:visible`).focus();
    await page.keyboard.press('Enter');
    await expect(dorm).toHaveAttribute('data-state', 'ready');
    await expect(
      dorm.getByRole('group', { name: 'bouldering', exact: true }).getByRole('radio').first(),
    ).toBeFocused();
    await expect(dorm.locator('input:checked')).toHaveCount(0);

    // "Show all" keeps its meaning: it also fills in the samples and opens the results.
    await page.getByRole('button', { name: 'Replay' }).click();
    await expect(dorm).toHaveAttribute('data-state', 'playing');
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(dorm).toHaveAttribute('data-state', 'done');
    await expect(dorm.locator('input:checked')).toHaveCount(4);
    await expect(dorm.locator('.sk__results')).toBeVisible();

    // Under reduced motion nothing draws, so there is nothing to skip.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/scenes/');
    await expect(scene(page, 'tracker')).toHaveAttribute('data-state', 'ready');
    await expect(page.locator(`${SK} [data-skip]:visible`)).toHaveCount(0);
  });

  test('the home page starts its first drawing from the first screen at 1280 × 800', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const tracker = scene(page, 'tracker');
    // A part of the drawing shows under the tiles: less than half (D79 waited for half), more
    // than the fifth it now waits for.
    const share = await tracker.locator('svg[data-svg]').evaluate((el) => {
      const box = el.getBoundingClientRect();
      return Math.max(0, Math.min(window.innerHeight, box.bottom) - box.top) / box.height;
    });
    expect(share).toBeGreaterThanOrEqual(0.2);
    expect(share).toBeLessThan(0.5);
    await expect(tracker.locator('[data-step][data-on]').first()).toBeVisible();
    await expect(page.locator(`${SK} [data-skip]:visible`)).toHaveText('Skip drawing');
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    // The tiles and the line over them are all in the first screen.
    await expect(page.locator(`${SK} .sk__guide`)).toBeInViewport({ ratio: 1 });
    await expect(page.locator(`${SK} .sk__tabs`)).toBeInViewport({ ratio: 1 });
  });
});

test.describe('sketch scenes: results that follow the visitor (Dec 11, 2026)', () => {
  test('Hands as Narrators asks for a guess, says whether it matches, and still shows each count', async ({
    page,
  }) => {
    await openStill(page);
    await open(page, 'reuptake');
    const active = scene(page, 'reuptake');
    const said = guessOf('reuptake').said;
    await expect(
      active.getByRole('group', { name: 'Which reason do you think was most common?' }),
    ).toBeVisible();
    await expect(active.locator('.sk__prompt')).toHaveText(
      'Your turn. Guess first. Then pick any reason to see how often the study inferred it.',
    );
    // Before the guess, no answer and no count shows.
    await expect(verdict(active)).toHaveCount(0);
    await expect(outcome(active)).toHaveCount(0);
    await expect(active.locator('.sk__results')).toBeHidden();
    const before = await heightOf(active);
    const heard = await listen(page);
    await active.getByRole('radio', { name: 'Distraction', exact: true }).check();
    await expect(verdict(active)).toHaveText(said.distraction!);
    await expect(verdict(active)).toHaveText(
      'You guessed Distraction. In the study, the most common reason was Forgot details: 249 of 397 episodes.',
    );
    await expect(outcome(active)).toHaveText(/^Distraction: 7 of 397 episodes/);
    await expect(active.locator('.sk__results')).toBeVisible();
    expect(await heightOf(active)).toBe(before);
    await expect.poll(heard).toContain(said.distraction!);
    await expect.poll(heard).toContain('Roughly a quarter');
    // Picking again shows each reason's count; the guess stays the guess.
    await active.getByRole('radio', { name: 'Forgot details', exact: true }).check();
    await expect(verdict(active)).toHaveText(said.distraction!);
    await expect(outcome(active)).toHaveText(/^Forgot details: 249 of 397 episodes/);
    expect(await heightOf(active)).toBe(before);
    // A guess that matches.
    await page.getByRole('button', { name: 'Replay' }).click();
    await expect(active).toHaveAttribute('data-state', 'ready');
    await expect(verdict(active)).toHaveCount(0);
    await active.getByRole('radio', { name: 'Forgot details', exact: true }).check();
    await expect(verdict(active)).toHaveText(
      'Your guess matches the study: Forgot details was by far the most common reason, 249 of 397 episodes.',
    );
    expect(await heightOf(active)).toBe(before);
    // Nobody guessed: "Show all" gives the study's answer and compares it with nothing.
    await page.getByRole('button', { name: 'Replay' }).click();
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(verdict(active)).toHaveText(
      'The study’s answer: Forgot details, 249 of 397 episodes.',
    );
    await expect(active.locator('.sk__sample-note')).toBeVisible();
    // A pick after that is not a guess: the answer stays as it was shown.
    await active.getByRole('radio', { name: 'Improve quality', exact: true }).check();
    await expect(verdict(active)).toHaveText(
      'The study’s answer: Forgot details, 249 of 397 episodes.',
    );
    expect(await heightOf(active)).toBe(before);
  });

  test('the classroom tablet asks which view is quickest to take in, and compares the guess with the study', async ({
    page,
  }) => {
    await openStill(page);
    await open(page, 'views');
    const active = scene(page, 'views');
    const said = guessOf('views').said;
    await expect(
      active.getByRole('group', {
        name: 'Which view do you expect to take in with the least time and effort?',
      }),
    ).toBeVisible();
    const before = await heightOf(active);
    for (const [label, value] of [
      ['Mind map', 'map'],
      ['Story illustration', 'story'],
      ['Plain text', 'text'],
    ] as const) {
      await expect(verdict(active)).toHaveCount(0);
      await active.getByRole('radio', { name: label, exact: true }).check();
      await expect(verdict(active), label).toHaveText(said[value]!);
      expect(await pictured(active), label).toEqual([`pick-${value}`]);
      await expect(active.locator('.sk__results')).toContainText(
        'the story illustration, and to a lesser extent the mind map, lowered the mental effort',
      );
      expect(await heightOf(active), label).toBe(before);
      await page.getByRole('button', { name: 'Replay' }).click();
      await expect(active).toHaveAttribute('data-state', 'ready');
    }
  });

  test('the staff room asks the visitor to sort its examples, counts the matches, then shows the paper’s categories', async ({
    page,
  }) => {
    await openStill(page);
    await open(page, 'context');
    const active = scene(page, 'context');
    const row = (name: string) => active.getByRole('group', { name, exact: true });
    const frost = row('The week of the first frost');
    const soccer = row('A weekend soccer game');
    const river = row('The river on the way to school');
    await expect(active.locator('.sk__panel-title')).toHaveText('Three made-up examples');
    await expect(active.locator('.sk__prompt')).toHaveText(
      'Your turn. Sort each example into the kind of context it draws on.',
    );
    for (const group of [frost, soccer, river])
      await expect(group.locator('.sk__choice-face')).toHaveText(['Time', 'Activity', 'Location']);
    // Nothing sorted: no count, no kind under the examples, no bubble lit, results waiting.
    await expect(active.locator('[data-tally]')).toHaveText('');
    for (const line of await active.locator('.sk__written').all()) await expect(line).toBeHidden();
    expect(await pictured(active)).toEqual([]);
    await expect(active.locator('.sk__results')).toBeHidden();
    await expect(active.locator('.sk__after .sk__locked')).toHaveText(
      'Sort the three examples to see what the focus groups found.',
    );
    const before = await heightOf(active);
    const heard = await listen(page);
    // With the keyboard: Space picks, the arrow keys move along a row's kinds.
    await frost.getByRole('radio', { name: 'Time' }).focus();
    await page.keyboard.press('Space');
    await expect(frost.getByRole('radio', { name: 'Time' })).toBeChecked();
    expect(await pictured(active)).toEqual(['pick-time']);
    await soccer.getByRole('radio', { name: 'Location' }).check();
    expect(await pictured(active)).toEqual(['pick-location', 'pick-time']);
    await expect(active.locator('.sk__results')).toBeHidden();
    await river.getByRole('radio', { name: 'Time' }).focus();
    await page.keyboard.press('Space');
    // The last row sorted: the count and the results it released are read out once.
    await expect.poll(heard).toContain('You sorted 1 of 3 as each example was written.');
    await expect.poll(heard).toContain('From the focus groups');
    await page.keyboard.press('ArrowRight');
    await expect(river.getByRole('radio', { name: 'Activity' })).toBeChecked();
    await expect(active).toHaveAttribute('data-state', 'done');
    await expect(active.locator('[data-tally]')).toHaveText(
      'You sorted 1 of 3 as each example was written.',
    );
    await expect(active.locator('.sk__written')).toHaveText([
      'Written for: Time.',
      'Written for: Activity.',
      'Written for: Location.',
    ]);
    for (const line of await active.locator('.sk__written').all()) await expect(line).toBeVisible();
    await expect(active.locator('.sk__results')).toBeVisible();
    await expect(active.locator('.sk__results')).toContainText(
      'the paper identifies three categories of context, time, activity and location',
    );
    expect(await heightOf(active)).toBe(before);
    await expect.poll(heard).toContain('You sorted 1 of 3 as each example was written.');
    // Sorted again: the count follows.
    await soccer.getByRole('radio', { name: 'Activity' }).check();
    await expect(active.locator('[data-tally]')).toHaveText(
      'You sorted 2 of 3 as each example was written.',
    );
    await river.getByRole('radio', { name: 'Location' }).check();
    await expect(active.locator('[data-tally]')).toHaveText(
      'You sorted 3 of 3 as each example was written.',
    );
    expect(await heightOf(active)).toBe(before);
    // "Show all" on a fresh step sorts each example as it was written, and says so.
    await page.getByRole('button', { name: 'Replay' }).click();
    await expect(active.locator('input:checked')).toHaveCount(0);
    expect(await pictured(active)).toEqual([]);
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(frost.getByRole('radio', { name: 'Time' })).toBeChecked();
    await expect(soccer.getByRole('radio', { name: 'Activity' })).toBeChecked();
    await expect(river.getByRole('radio', { name: 'Location' })).toBeChecked();
    await expect(active.locator('.sk__sample-note')).toBeVisible();
    await expect(active.locator('[data-tally]')).toBeHidden();
    expect(await pictured(active)).toEqual(['pick-activity', 'pick-location', 'pick-time']);
    expect(await heightOf(active)).toBe(before);
  });

  test('the dorm puts the visitor’s count beside the study’s; the garage says what saving the “work gloves” means', async ({
    page,
  }) => {
    await openStill(page);
    await open(page, 'dorm');
    const dorm = scene(page, 'dorm');
    for (const [name, mark] of [
      ['bouldering', 'Confirm'],
      ['film photography', 'Reject'],
      ['home espresso', 'Reject'],
      ['car insurance', 'Reject'],
    ])
      await dorm
        .getByRole('group', { name, exact: true })
        .getByRole('radio', { name: mark })
        .check();
    await expect(dorm.locator('[data-tally]')).toHaveText(
      'You confirmed 1 of 4 (25%). Students in the study confirmed 69.8% of theirs.',
    );

    await open(page, 'home');
    const home = scene(page, 'home');
    const proposal = (name: string) =>
      home.locator('.sk__entry').filter({ has: page.locator('.sk__name', { hasText: name }) });
    const wrong = home.locator('[data-wrong] .sk__when:visible');
    const before = await heightOf(home);
    await proposal('Paint cans').getByRole('radio', { name: 'Confirm' }).check();
    await proposal('Work gloves').getByRole('radio', { name: 'Confirm' }).check();
    // Not yet: the review is not done.
    await expect(home.locator('[data-tally]')).toHaveText('');
    await expect(wrong).toHaveCount(0);
    await proposal('Extension cord').getByRole('radio', { name: 'Discard' }).check();
    await expect(home.locator('[data-tally]')).toHaveText('You saved 2 of 3 proposals.');
    await expect(wrong).toHaveText(
      'You saved the “work gloves”, but in this photo they are an old rag: the record now holds gloves that are not on the shelf.',
    );
    // The tally and the line keep their room: the scene did not grow (it grew 19.9 px before).
    expect(await heightOf(home)).toBe(before);
    await expect(home.locator('.sk__results')).toBeHidden();
    await home.getByRole('radio', { name: 'Drill battery', exact: true }).check();
    await expect(home.locator('.sk__results')).toBeVisible();
    expect(await heightOf(home)).toBe(before);
    await proposal('Work gloves').getByRole('radio', { name: 'Discard' }).check();
    await expect(wrong).toHaveText(
      'You discarded the “work gloves”: in this photo they are an old rag, so they stay out of the record.',
    );
    await expect(home.locator('[data-tally]')).toHaveText('You saved 1 of 3 proposals.');
    expect(await heightOf(home)).toBe(before);
    // With the samples, the scene says nothing of a choice the visitor did not make.
    await page.getByRole('button', { name: 'Replay' }).click();
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(wrong).toHaveCount(0);
    await expect(home.locator('[data-tally]')).toBeHidden();
    expect(await heightOf(home)).toBe(before);
  });

  test('no scene changes height when the visitor does its step, at this width', async ({
    page,
  }) => {
    await openStill(page);
    /** The visitor's own step, scene by scene. */
    const steps: Record<string, (active: Locator) => Promise<void>> = {
      tracker: (active) => active.getByRole('radio', { name: 'No' }).check(),
      dorm: async (active) => {
        for (const row of await active.locator('.sk__marks').all())
          await row.getByRole('radio', { name: 'Confirm' }).check();
      },
      dining: async (active) => {
        for (const row of await active.locator('.sk__marks').all())
          await row.getByRole('radio', { name: 'Reject' }).check();
      },
      puppet: (active) => active.getByRole('button', { name: 'Turn the puppet' }).click(),
      reuptake: (active) =>
        active.getByRole('radio', { name: 'Organize connections', exact: true }).check(),
      city: (active) => active.getByRole('switch', { name: 'Sensor', exact: true }).uncheck(),
      home: async (active) => {
        for (const row of await active.locator('.sk__marks').all())
          await row.getByRole('radio', { name: 'Confirm' }).check();
        await active.getByRole('radio', { name: 'Bike pump', exact: true }).check();
      },
      views: (active) => active.getByRole('radio', { name: 'Plain text', exact: true }).check(),
      pris: (active) => active.getByRole('radio', { name: /pizza/ }).check(),
      zoom: (active) => active.getByRole('radio', { name: /beehive/ }).check(),
      context: async (active) => {
        for (const row of await active.locator('.sk__sort').all())
          await row.getByRole('radio', { name: 'Location' }).check();
      },
    };
    for (const item of SCENES) {
      if (item.id !== 'tracker') await open(page, item.id);
      const active = scene(page, item.id);
      const before = await heightOf(active);
      await steps[item.id]!(active);
      await expect(active, item.id).toHaveAttribute('data-state', 'done');
      await expect(active.locator('.sk__results'), item.id).toBeVisible();
      expect(await heightOf(active), item.id).toBe(before);
    }
  });
});

test.describe('sketch scenes: moving between them (Dec 11, 2026)', () => {
  test('"Next scene" under each scene opens the next, keeps the tiles in view and the focus on the new tile', async ({
    page,
  }) => {
    await openStill(page);
    for (const [index, item] of SCENES.entries()) {
      const following = SCENES[(index + 1) % SCENES.length]!;
      const button = scene(page, item.id).locator('[data-next]');
      await expect(button, item.id).toHaveAccessibleName(
        `${index === SCENES.length - 1 ? CONTROLS.first : CONTROLS.next}: ${following.label}`,
      );
      await button.scrollIntoViewIfNeeded();
      await button.click();
      await expect(tab(page, following.id)).toHaveAttribute('aria-pressed', 'true');
      await expect(scene(page, following.id)).toBeVisible();
      await expect(tab(page, following.id)).toBeFocused();
      await expect(page).toHaveURL(new RegExp(`/scenes/#sk-${following.id}$`));
      // The new scene's drawing is in the window, whole.
      await expect(scene(page, following.id).locator('svg[data-svg]')).toBeInViewport({
        ratio: 1,
      });
    }
    // Round the eleven, back at the first.
    await expect(tab(page, 'tracker')).toHaveAttribute('aria-pressed', 'true');
  });

  test('a tile shows a tick, and says "Step done", once the visitor has done its step; not for samples', async ({
    page,
  }) => {
    await openStill(page);
    const tick = (id: string) => tab(page, id).locator('.sk__tab-done');
    for (const item of SCENES) await expect(tick(item.id)).toBeHidden();
    await expect(tab(page, 'tracker')).toHaveAccessibleDescription('');
    await scene(page, 'tracker').getByRole('radio', { name: 'Yes' }).check();
    await expect(tick('tracker')).toBeVisible();
    await expect(tab(page, 'tracker')).toHaveAttribute('data-done', '');
    await expect(tab(page, 'tracker')).toHaveAccessibleDescription(CONTROLS.done);
    // The name stays the scene's.
    await expect(tab(page, 'tracker')).toHaveAccessibleName('Desk, browser');
    // The tick is a drawn shape (a path in a ring), not a color.
    expect(await tick('tracker').locator('path').count()).toBe(1);
    // "Show all" answers with samples: not the visitor's step.
    await open(page, 'dorm');
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(scene(page, 'dorm')).toHaveAttribute('data-state', 'done');
    await expect(tick('dorm')).toBeHidden();
    // Replay takes the tick away.
    await tab(page, 'tracker').click();
    await page.getByRole('button', { name: 'Replay' }).click();
    await expect(tick('tracker')).toBeHidden();
    await expect(tab(page, 'tracker')).toHaveAccessibleDescription('');
    // In forced colors the tick is drawn in the system's colors.
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await scene(page, 'tracker').getByRole('radio', { name: 'No' }).check();
    await expect(tick('tracker')).toBeVisible();
    const stroke = await tick('tracker').evaluate((el) => getComputedStyle(el).stroke);
    const canvas = await tick('tracker').evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(stroke).not.toBe(canvas);
  });

  test('the address follows the open scene, on /scenes/ and the home page, without adding to history', async ({
    page,
  }) => {
    await openStill(page);
    const length = await page.evaluate(() => history.length);
    await open(page, 'dorm');
    await expect(page).toHaveURL(/\/scenes\/#sk-dorm$/);
    await open(page, 'city');
    await expect(page).toHaveURL(/\/scenes\/#sk-city$/);
    expect(await page.evaluate(() => history.length)).toBe(length);
    // A reload, or the link shared, opens that scene.
    await page.reload();
    await expect(tab(page, 'city')).toHaveAttribute('aria-pressed', 'true');
    await expect(scene(page, 'city')).toBeVisible();
    // The home page holds all eleven too (D111): its address follows them in the same way.
    await openStill(page, '/');
    await open(page, 'home');
    await expect(page).toHaveURL(/\/#sk-home$/);
    await page.reload();
    await expect(page).toHaveURL(/\/#sk-home$/);
    await expect(tab(page, 'home')).toHaveAttribute('aria-pressed', 'true');
    await expect(scene(page, 'home')).toBeVisible();
  });

  test('on a phone a tile tap brings its scene up from below the tiles, with motion and without', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const motion of ['no-preference', 'reduce'] as const) {
      await page.emulateMedia({ reducedMotion: motion });
      await page.goto('/scenes/');
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      // The tiles fill the first screen; the scene starts below it.
      const drawing = scene(page, 'city').locator('svg[data-svg]');
      await tab(page, 'city').click();
      await expect(drawing, motion).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => window.scrollY), motion).toBeGreaterThan(0);
      // Replay, Show all and, while the scene draws, Skip drawing are at the top, above it.
      await expect(page.getByRole('button', { name: 'Show all' }), motion).toBeInViewport();
      if (motion === 'no-preference')
        await expect(page.locator(`${SK} [data-skip]:visible`)).toBeInViewport();
      // A tile tap while its drawing is already in view does not move the page (once the
      // smooth scroll has come to rest).
      await expect
        .poll(
          async () => {
            const first = await page.evaluate(() => window.scrollY);
            await page.waitForTimeout(250);
            return first === (await page.evaluate(() => window.scrollY));
          },
          { message: motion },
        )
        .toBe(true);
      const at = await page.evaluate(() => window.scrollY);
      await tab(page, 'city').evaluate((el) => (el as HTMLElement).click());
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => window.scrollY), motion).toBe(at);
    }
  });

  test('a sample answer that "Show all" filled in becomes the visitor’s own when clicked', async ({
    page,
  }) => {
    await openStill(page);
    // The tracker's one answer.
    const tracker = scene(page, 'tracker');
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(tracker.locator('.sk__sample-note')).toBeVisible();
    await tracker.getByRole('radio', { name: 'Yes' }).click();
    await expect(tracker.locator('.sk__sample-note')).toBeHidden();
    await expect(tab(page, 'tracker')).toHaveAttribute('data-done', '');
    // The dorm's four marks, each clicked as the sample left it.
    await open(page, 'dorm');
    const dorm = scene(page, 'dorm');
    await page.getByRole('button', { name: 'Show all' }).click();
    const samples: Array<[string, string]> = [
      ['bouldering', 'Confirm'],
      ['film photography', 'Confirm'],
      ['home espresso', 'Confirm'],
      ['car insurance', 'Reject'],
    ];
    for (const [index, [name, mark]] of samples.entries()) {
      const radio = dorm
        .getByRole('group', { name, exact: true })
        .getByRole('radio', { name: mark });
      await expect(radio).toBeChecked();
      await radio.click();
      if (index < samples.length - 1) await expect(dorm.locator('.sk__sample-note')).toBeVisible();
    }
    await expect(dorm.locator('.sk__sample-note')).toBeHidden();
    await expect(dorm.locator('[data-tally]')).toHaveText(
      'You confirmed 3 of 4 (75%). Students in the study confirmed 69.8% of theirs.',
    );
    await expect(tab(page, 'dorm')).toHaveAttribute('data-done', '');
    // A pick: the Kinect scene's sample sentence.
    await open(page, 'pris');
    const pris = scene(page, 'pris');
    await page.getByRole('button', { name: 'Show all' }).click();
    await pris.getByRole('radio', { name: '“Today: volcanoes.”' }).click();
    await expect(pris.locator('.sk__sample-note')).toBeHidden();
  });
});

test.describe('sketch scenes: without JavaScript, and accessibility (Dec 11, 2026)', () => {
  test('without JavaScript every new line is either complete and true, or not there', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/scenes/');
    await expect(page.locator(`${SK} .sk__scene:visible`)).toHaveCount(11);
    // The controls that need the script are not shown.
    await expect(page.locator(`${SK} .sk__guide`)).toBeHidden();
    await expect(page.locator(`${SK} [data-next]:visible`)).toHaveCount(0);
    await expect(page.locator(`${SK} [data-skip]:visible`)).toHaveCount(0);
    // The guesses: the question, the sample, and the study's answer with nothing to compare.
    const reuptake = scene(page, 'reuptake');
    await expect(
      reuptake.getByRole('group', { name: 'Which reason do you think was most common?' }),
    ).toBeVisible();
    await expect(verdict(reuptake)).toHaveText(guessOf('reuptake').shown);
    await expect(reuptake.locator('.sk__sample-note')).toBeVisible();
    await expect(verdict(scene(page, 'views'))).toHaveText(guessOf('views').shown);
    // The sorting: each example where it was written, said to be a sample; no count.
    const context2 = scene(page, 'context');
    await expect(context2.locator('input:checked')).toHaveCount(3);
    await expect(context2.locator('input:enabled')).toHaveCount(0);
    for (const [name, kind] of [
      ['The week of the first frost', 'Time'],
      ['A weekend soccer game', 'Activity'],
      ['The river on the way to school', 'Location'],
    ])
      await expect(
        context2.getByRole('group', { name, exact: true }).getByRole('radio', { name: kind }),
      ).toBeChecked();
    for (const line of await context2.locator('.sk__written').all())
      await expect(line).toBeVisible();
    await expect(context2.locator('.sk__sample-note')).toBeVisible();
    await expect(context2.locator('[data-tally]')).toBeHidden();
    await expect(context2.locator('.sk__after > .sk__results')).toBeVisible();
    expect(await pictured(context2)).toEqual(['pick-activity', 'pick-location', 'pick-time']);
    // No count and no word on a choice nobody made.
    for (const id of ['dorm', 'dining', 'home'])
      await expect(scene(page, id).locator('[data-tally]'), id).toBeHidden();
    await expect(scene(page, 'home').locator('[data-wrong] .sk__when:visible')).toHaveCount(0);
    // The unseen lines that hold room are not read as text.
    expect(await scene(page, 'dorm').innerText()).not.toContain('100%');
    await context.close();
  });

  test('has no accessibility violations in the new states, light and dark, motion reduced or not', async ({
    page,
  }) => {
    test.slow();
    const scan = async (label: string) => {
      const results = await new AxeBuilder({ page })
        .include(SK)
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`),
        label,
      ).toEqual([]);
    };
    for (const colorScheme of ['light', 'dark'] as const) {
      for (const path of ['/scenes/', '/']) {
        await openStill(page, path);
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
        const where = `${path}, ${colorScheme}`;
        await scene(page, 'tracker').getByRole('radio', { name: 'Yes' }).check();
        await scan(`${where}, tracker done, its tile ticked`);
        await open(page, 'reuptake');
        await scene(page, 'reuptake')
          .getByRole('radio', { name: 'Distraction', exact: true })
          .check();
        await scan(`${where}, guess made`);
        await open(page, 'context');
        for (const row of await scene(page, 'context').locator('.sk__sort').all())
          await row.getByRole('radio', { name: 'Time' }).check();
        await scan(`${where}, examples sorted`);
        await open(page, 'home');
        for (const row of await scene(page, 'home').locator('.sk__marks').all())
          await row.getByRole('radio', { name: 'Confirm' }).check();
        await scene(page, 'home')
          .getByRole('radio', { name: 'Drill battery', exact: true })
          .check();
        await scan(`${where}, proposals reviewed`);
        await open(page, 'dorm');
        for (const row of await scene(page, 'dorm').locator('.sk__marks').all())
          await row.getByRole('radio', { name: 'Reject' }).check();
        await scan(`${where}, interests marked`);
      }
      // With motion: a scene drawing, with "Skip drawing" shown.
      await isolate(page);
      await page.emulateMedia({ colorScheme, reducedMotion: 'no-preference' });
      await page.goto('/scenes/');
      await tab(page, 'views').click();
      await expect(scene(page, 'views')).toHaveAttribute('data-state', 'playing');
      await expect(page.locator(`${SK} [data-skip]:visible`)).toHaveText('Skip drawing');
      await scan(`/scenes/, ${colorScheme}, drawing`);
    }
  });
});
