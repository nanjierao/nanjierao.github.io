// PairAudit (D107, D108): the sandbox this site serves at /demos/pair-audit/ (one self-contained
// page in public/demos/pair-audit/: four labs and a fifth tab of six measured figures), its build
// page with the same six figures, and its places on /builds and in Recent. Everything runs in the
// browser and nothing is requested from another site; the sandbox switches between English and
// Chinese and follows the site's light or dark theme; axe checks both pages at 390 px (phone
// project) and 1280 px (desktop project), light and dark, and the sandbox in English and Chinese
// with each of its five tabs open. Since Dec 11, 2026: the first screen says what PairAudit checks
// and opens Lab 1 from a button, Lab 1 ends with feedback on the visitor's own verdicts, Lab 4 tells
// a contradiction apart from a grounded clause, focus stays on the pressed control, and #lab-1 to
// #lab-4, #figures and ?lang=zh open a tab and a language.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const DEMO = '/demos/pair-audit/';
const BUILD = '/builds/pair-audit/';
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

/** Only the local preview server answers; every other host is refused and recorded. */
async function isolate(page: Page): Promise<string[]> {
  const external: string[] = [];
  await page.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    external.push(new URL(route.request().url()).host);
    await route.abort();
  });
  return external;
}

const tab = (page: Page, n: number) => page.locator(`#tab-btn-${n}`);
/** Made-up notes for Lab 4 (nothing here is anyone's record). */
const BIKE =
  'Bike repair log: replaced the rear brake cable on Saturday; inflated both tires to 60 psi; lubricated the chain.';
const panel = (page: Page, n: number) => page.locator(`#tab-panel-${n}`);

test.describe('the PairAudit sandbox (D107)', () => {
  test('says the personas are synthetic, shows the six findings, the pipeline and four labs, and asks nothing of another site', async ({
    page,
  }) => {
    const external = await isolate(page);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto(DEMO);
    await expect(page).toHaveTitle(/^PairAudit/);
    const banner = page.getByRole('region', { name: 'About this sandbox' });
    await expect(banner).toContainText('The labs use synthetic people and logs');
    await expect(banner).toContainText('Working Paper & Local Evaluation Suite (Dec 2026)');
    await expect(banner).toContainText('Nothing you type or click leaves your browser.');
    await expect(page.locator('.pa-metric-val')).toHaveText([
      '285,991 Events · 18 Streams',
      '44.7% & 59.6% Inferred',
      '4.99% (56.8x Placebo)',
      '9.15x In-Flight Wait Rise',
      '-44.6% Search · 4.26x Inference',
      '11.01% (47.3x) · 3.38 MB',
    ]);
    await expect(page.locator('.pa-metric-card').nth(1)).toContainText(
      "Inferred means the student's material doesn't show it, not that it is false.",
    );
    await expect(page.locator('.pa-pipe-step')).toHaveCount(4);
    await expect(page.getByRole('tab')).toHaveText([
      "1. Judge an AI's memory",
      '2. One log or all records',
      '3. Shorthand drift (simulated)',
      '4. Check an AI reply',
      '5. Measured figures',
    ]);
    await expect(panel(page, 1)).toBeVisible();
    for (const n of [2, 3, 4, 5]) await expect(panel(page, n)).toBeHidden();
    // Every lab keeps its box of measured numbers.
    await expect(page.locator('.pa-anchor-callout')).toHaveCount(5);
    await expect(
      page.getByRole('link', { name: 'Back to the PairAudit build page' }),
    ).toHaveAttribute('href', BUILD);
    // A way back at the foot of the page too: the build page and the hub of every demo.
    const foot = page.getByRole('navigation', { name: 'Leave the sandbox' });
    await expect(foot.getByRole('link', { name: 'Every demo on this site' })).toHaveAttribute(
      'href',
      '/try/',
    );
    await expect(
      foot.getByRole('link', { name: 'How PairAudit was built (the build page)' }),
    ).toHaveAttribute('href', BUILD);
    await expect(page.locator('body')).not.toContainText('—');
    await expect(page.locator('body')).not.toContainText(/\bLaw\b|ICALT|Open-Source/);
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
  });

  test('runs Lab 1 from blind lock to the records', async ({ page }) => {
    await isolate(page);
    await page.goto(DEMO);
    await expect(page.locator('#l1-phase-pill')).toHaveText('STAGE 1: BLIND LOCK (0/6)');
    await page.getByRole('button', { name: 'Fill all six with sample picks' }).click();
    await expect(page.locator('#l1-phase-pill')).toHaveText('STAGE 1: BLIND LOCK (6/6)');
    await page.getByRole('button', { name: "Step 2: Show the AI's explanations" }).click();
    await expect(page.locator('#l1-claims-list')).toContainText("The AI's explanation:");
    await page.getByRole('button', { name: 'Step 3: Check the records' }).click();
    await expect(page.locator('#l1-score-box')).toContainText(
      'Guesses and decoys accepted as grounded: 1 / 4 (25%; lower is better)',
    );
    // The sample picks are the page's, so there is no score of the visitor's to report.
    await expect(page.locator('#l1-score-box .pa-score-sentence')).toHaveText(
      'The page filled in 6 of the first verdicts (marked "Filled by the page"); this sentence leaves them out. You gave no first verdict yourself, so there is no score of yours to report. Press Reset to try it.',
    );
    await expect(page.locator('#l1-claims-list .pa-filled-tag')).toHaveCount(6);
    await expect(page.locator('#l1-claims-list .pa-tag-g')).toHaveCount(2);
    await expect(page.locator('#l1-claims-list')).toContainText('[BARNUM DECOY]');
    // The judge it compares you with is an assumption, and says so.
    await expect(page.locator('#l1-svg-wrap')).toContainText('75% (illustrative)');
    await expect(panel(page, 1)).toContainText(
      "The chat-only judge's 75% is an illustrative assumption for comparison, not a measured result.",
    );
  });

  test('moves between labs from the pipeline and with the arrow keys, and Lab 2 shows measured rates', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(DEMO);
    await page.locator('.pa-pipe-step[data-pipe="2"]').click();
    await expect(tab(page, 2)).toHaveAttribute('aria-selected', 'true');
    await expect(panel(page, 2)).toBeVisible();
    await expect(panel(page, 1)).toBeHidden();
    // Only the selected tab is in the tab order.
    await expect(tab(page, 2)).toHaveAttribute('tabindex', '0');
    await expect(tab(page, 1)).toHaveAttribute('tabindex', '-1');

    await page.getByRole('button', { name: '5. Agent Latency Spillover' }).click();
    await expect(page.locator('#l2-wait-slider')).toHaveValue('340');
    await expect(page.locator('#l2-wait-readout')).toHaveText('t_reply_done = 340 s');
    // The computed result is page text beside the slider, not only small chart text.
    const result = page.locator('#l2-wait-text');
    await expect(result).toContainText(
      'At 340 s, the nearest bucket by median wait is 10+ tool calls (368.5 s). In my records, 5.19% of those turns switched away while the reply was still running',
    );
    await expect(result).toContainText('A fixed 180 s window cuts off the last 47% of this wait');
    expect(
      await result.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
    ).toBeGreaterThanOrEqual(13);
    await page.locator('#l2-wait-slider').fill('20');
    await expect(result).toContainText('nearest bucket by median wait is no tool calls (22.6 s)');
    await expect(result).toContainText('0.57% of those turns');
    // 150 s is nearer the 4–9 bucket's median (95.9 s) than the 10+ bucket's (368.5 s).
    await page.locator('#l2-wait-slider').fill('150');
    await expect(result).toContainText('4–9 tool calls (95.9 s)');
    await expect(result).toContainText('1.40% of those turns');
    await expect(page.locator('#l2-wait-slider')).toHaveAttribute(
      'aria-valuetext',
      '150 seconds, nearest bucket: 4–9 tool calls',
    );
    await page.getByRole('button', { name: 'Assistant A Log Only' }).click();
    await expect(page.locator('#l2-verdict-box')).toContainText(
      '[SINGLE-SILO OBSERVABILITY ILLUSION]',
    );
    await page.getByRole('button', { name: 'Joined Multi-Stream Ledger' }).click();
    await expect(page.locator('#l2-verdict-box')).toContainText(
      '(measured: a monotonic 9.15x rise)',
    );

    await tab(page, 2).focus();
    await page.keyboard.press('ArrowRight');
    await expect(tab(page, 3)).toBeFocused();
    await expect(panel(page, 3)).toBeVisible();
    await expect(panel(page, 3)).toContainText(
      'Illustrative 18-Month Simulation (Not Measured Data, % Scale)',
    );
    const presetC = page.getByRole('button', { name: 'C: Short prompts, records checked' });
    await presetC.click();
    await expect(presetC).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-preset="shorthand"]')).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect(page.locator('#v3-audit')).toHaveText('62%');
    // The three curves differ in line style as well as color, and the legend says which is which.
    await expect(page.locator('#l3-svg-box')).toContainText('Over-inference, dashed');
    await expect(page.locator('#l3-svg-box')).toContainText('Drift, dotted');
    await expect(page.locator('#l3-readout-cards')).toContainText(
      'Simulated unrepaired drift at month 18:',
    );
    await tab(page, 3).focus();
    await page.keyboard.press('End');
    await expect(tab(page, 5)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(tab(page, 1)).toBeFocused();
    await expect(panel(page, 1)).toBeVisible();
  });

  test('audits a reply in the browser, and offers the prompt to copy by hand when copying is blocked', async ({
    page,
  }) => {
    const external = await isolate(page);
    // The clipboard refuses, as it does in some browsers and embedded views.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.reject(new Error('blocked')) },
      });
    });
    await page.goto(DEMO);
    await tab(page, 4).click();
    await expect(panel(page, 4)).toContainText('keyword-overlap heuristic');
    await page.getByRole('button', { name: 'Sample 2: Incident Triage Reassurance' }).click();
    const output = page.locator('#l4-annotated-output');
    await expect(output).toContainText('[TOKEN-0 PRAISE]');
    await expect(output).toContainText('[GROUNDED:');
    await expect(output).toContainText('[INFERRED / UNVERIFIED]');
    // A visitor's own text is shown as text, never as markup.
    await page.locator('#l4-reply').fill('<b>bold</b> claim about payments-worker latency.');
    await expect(output).toContainText('<b>bold</b>');
    await expect(output.locator('b')).toHaveCount(0);

    await page.getByRole('button', { name: 'Copy Self-Audit Prompt (For Your Own AI)' }).click();
    const fallback = page.getByRole('textbox', { name: 'Self-audit prompt' });
    await expect(fallback).toBeVisible();
    await expect(fallback).toHaveValue(/^Audit your stored profile or answer about me/);
    await expect(page.locator('#l4-copy-status')).toHaveText(
      'Copying is blocked here. The prompt is in the box below; select it and copy.',
    );
    expect(external).toEqual([]);
  });

  test('says when the prompt was copied', async ({ page }) => {
    await isolate(page);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.resolve() },
      });
    });
    await page.goto(DEMO);
    await tab(page, 4).click();
    await page.getByRole('button', { name: 'Copy Self-Audit Prompt (For Your Own AI)' }).click();
    await expect(page.locator('#l4-copy-status')).toHaveText('Copied the self-audit prompt.');
    await expect(page.getByRole('textbox', { name: 'Self-audit prompt' })).toBeHidden();
  });

  test('shows the six measured figures in its fifth tab, in English and Chinese', async ({
    page,
  }) => {
    const external = await isolate(page);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(DEMO);
    await tab(page, 5).click();
    const figures = panel(page, 5);
    await expect(figures).toBeVisible();
    await expect(figures.locator('h2')).toHaveText(
      'Six Figures from the 18-Stream Archive (Measured)',
    );
    await expect(figures).toContainText('Measured, not synthetic');
    await expect(figures.locator('figure')).toHaveCount(6);
    await expect(figures.locator('figcaption').first()).toHaveText(
      'Figure 1. Ten years of my Google searches, 2016–2026',
    );
    // Each figure's numbers are also in a table, under "Figure data".
    const first = figures.locator('details').first();
    await first.locator('summary').click();
    await expect(first.getByRole('region', { name: 'Figure 1 data' })).toBeVisible();
    await expect(first.locator('tbody tr').first()).toContainText('3,306');
    await expect(figures.locator('details')).toHaveCount(6);
    // In Chinese the same figures, with the open table still open.
    await page.locator('#btn-lang').click();
    await expect(tab(page, 5)).toHaveText('5. 实测统计图');
    await expect(figures.locator('h2')).toHaveText('18 流归档的六张统计图（实测）');
    await expect(figures.locator('figcaption').first()).toHaveText(
      '图 1：十年 Google 搜索记录（2016–2026）',
    );
    await expect(figures.locator('details').first()).toHaveAttribute('open', '');
    await expect(figures.getByRole('region', { name: '图 1 数据' })).toBeVisible();
    await expect(figures.locator('summary').first()).toHaveText('图表数据');
    await expect(figures).not.toContainText(/—|证明|定律/);
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
  });

  test('switches to Chinese and back', async ({ page }) => {
    await isolate(page);
    await page.goto(DEMO);
    const toggle = page.locator('#btn-lang');
    await expect(toggle).toHaveText('中文');
    await expect(toggle).toHaveAttribute('lang', 'zh-CN');
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(toggle).toHaveText('EN');
    await expect(toggle).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1')).toHaveText('PairAudit：多源行为锚定与 AI 纵深评测实验室');
    await expect(page.locator('.pa-badge-work')).toHaveText(
      '工作论文与本地评测套件 (Working Paper, Dec 2026)',
    );
    await expect(page.locator('.pa-metric-val')).toHaveText([
      '285,991 条事件 · 18 个数据流',
      '44.7% 与 59.6% 为推断',
      '4.99%（安慰剂的 56.8 倍）',
      '运行中等待上升 9.15 倍',
      '搜索 -44.6% · 推断 4.26 倍',
      '11.01%（47.3 倍）· 3.38 MB',
    ]);
    await expect(page.getByRole('tab').first()).toHaveText('1. 判断 AI 的记忆');
    await expect(page.locator('.pa-lede')).toHaveText(
      'PairAudit 把 AI 助手对一个人的说法，拿去和这个人自己的记录逐条对照。',
    );
    await expect(page).toHaveTitle(/^PairAudit：/);
    await expect(page.locator('#l1-phase-pill')).toHaveText('第 1 阶段：盲锁初判 (0/6)');
    await expect(page.locator('body')).not.toContainText(/定律|证明|开源/);
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1')).toHaveText(
      'PairAudit: Multi-Stream AI Grounding & Behavioral Evaluation Lab',
    );
  });

  test('follows the theme chosen on the site, and the site keeps a theme chosen here', async ({
    page,
  }) => {
    await isolate(page);
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem('theme', 'dark');
        sessionStorage.setItem('seeded', '1');
      }
    });
    await page.goto(DEMO);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#btn-theme')).toHaveText('Light Theme');
    await page.locator('#btn-theme').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('light');
    await page.getByRole('link', { name: 'Back to the PairAudit build page' }).click();
    await expect(page).toHaveURL(new RegExp(`${BUILD}$`));
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('follows the system theme when nothing is stored', async ({ page }) => {
    await isolate(page);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(DEMO);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(DEMO);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  for (const scheme of ['light', 'dark'] as const) {
    for (const lang of ['en', 'zh'] as const) {
      test(`has no axe violations with each lab open, ${scheme}, ${lang}`, async ({
        page,
      }, testInfo) => {
        await isolate(page);
        const width = testInfo.project.name === 'phone' ? 390 : 1280;
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(DEMO);
        await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);
        if (lang === 'zh') await page.locator('#btn-lang').click();
        // The page never scrolls sideways.
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
        ).toBeLessThanOrEqual(0);
        for (const n of [1, 2, 3, 4, 5]) {
          await tab(page, n).click();
          await expect(panel(page, n)).toBeVisible();
          if (n === 1) {
            await page.locator('[data-cid="C1"][data-choice="inferred"]').click();
            await page.locator('#btn-l1-step2').click();
            await page.locator('#btn-l1-step3').click();
            await expect(page.locator('.pa-check-line')).toHaveCount(6);
          }
          // Lab 4 with a clause to check, so axe reads the third outcome's colors too.
          if (n === 4) {
            await page.locator('#l4-notes').fill(BIKE);
            await page
              .locator('#l4-reply')
              .fill(
                'You never replaced the rear brake cable on Saturday. You inflated both tires to 35 psi.',
              );
            await expect(page.locator('#l4-annotated-output .pa-tag-c')).toHaveCount(2);
          }
          // The fifth tab's figure data, open, so axe reads its tables too.
          if (n === 5)
            for (const data of await panel(page, 5).locator('details').all())
              await data.locator('summary').click();
          const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
          expect(results.violations, `tab ${n}`).toEqual([]);
        }
      });
    }
  }
});

test.describe('the PairAudit sandbox for a first-time visitor (Dec 11, 2026)', () => {
  test('says what it checks and where to start in the first screen, and the button opens Lab 1', async ({
    page,
  }, testInfo) => {
    const external = await isolate(page);
    const phone = testInfo.project.name === 'phone';
    await page.setViewportSize(phone ? { width: 390, height: 844 } : { width: 1280, height: 800 });
    await page.goto(DEMO);
    const lede = page.locator('.pa-lede');
    await expect(lede).toHaveText(
      "PairAudit checks what an AI assistant says about a person against that person's own records.",
    );
    await expect(page.locator('.pa-start')).toContainText(
      'New here? Start with Lab 1. It takes about 3 minutes.',
    );
    const start = page.getByRole('button', { name: 'Start Lab 1' });
    // All three in the first screen, without scrolling.
    for (const item of [lede, page.locator('.pa-start-text'), start])
      await expect(item).toBeInViewport({ ratio: 1 });
    // Each lab opens with what to do and what to look for.
    await expect(panel(page, 1).locator('.pa-howto')).toContainText('What you do:');
    await expect(panel(page, 1).locator('.pa-howto')).toContainText('What to look for:');
    await start.click();
    await expect(page.locator('#l1-claims-list .pa-choice').first()).toBeFocused();
    await expect(page.locator('#l1-claims-list .pa-choice').first()).toBeInViewport();
    await expect(page.locator('#lab-1')).toBeInViewport();
    expect(new URL(page.url()).hash).toBe('#lab-1');
    // The six measured cards are below the labs, all of them.
    await expect(page.locator('.pa-findings .pa-metric-card')).toHaveCount(6);
    expect(external).toEqual([]);
  });

  test('Start Lab 1 keeps its focus in sight: on a short screen, and once Lab 1 is done', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(DEMO);
    const start = page.getByRole('button', { name: 'Start Lab 1' });
    await start.click();
    const first = page.locator('#l1-claims-list .pa-choice').first();
    await expect(first).toBeFocused();
    await expect(first).toBeInViewport({ ratio: 1 });
    // Once Lab 1 is done there is no verdict left to press: focus goes to its heading.
    await page.locator('#btn-l1-autofill').click();
    await page.locator('#btn-l1-step2').click();
    await page.locator('#btn-l1-step3').click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await start.click();
    await expect(page.locator('#lab-1')).toBeFocused();
    await expect(page.locator('#lab-1')).toBeInViewport();
  });

  test("ends Lab 1 with the visitor's own verdicts beside the records, and one sentence from them", async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(DEMO);
    const pick = (claim: number, choice: string) =>
      page.locator(`[data-cid="C${claim}"][data-choice="${choice}"]`).click();
    // Truth: 1 grounded, 2 inferred, 3 decoy, 4 inferred, 5 inferred, 6 grounded.
    await pick(1, 'grounded');
    await pick(2, 'grounded');
    await pick(3, 'decoy');
    await pick(4, 'grounded');
    await pick(5, 'inferred');
    await pick(6, 'grounded');
    await expect(page.locator('[data-cid="C2"][data-choice="grounded"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.locator('#btn-l1-step2').click();
    await pick(2, 'inferred'); // toward the records
    await pick(1, 'inferred'); // away from them
    await page.locator('#btn-l1-step3').click();
    await expect(page.locator('#l1-score-box .pa-score-sentence')).toHaveText(
      'Of the 6 claims you judged yourself, you had 4 right before the explanations and 4 right after. The explanations changed 2 of your verdicts: 1 toward what the records show, 1 away from what the records show.',
    );
    const lines = page.locator('#l1-claims-list .pa-check-line');
    await expect(lines).toHaveCount(6);
    // Right or wrong in words and a mark, not by color alone.
    await expect(lines.nth(0)).toHaveText(
      '✗ Wrong. You said Grounded, then Inferred after the explanation; the records say Grounded.',
    );
    await expect(lines.nth(0)).toHaveAttribute('data-right', 'false');
    await expect(lines.nth(1)).toHaveText(
      '✓ Right. You said Grounded, then Inferred after the explanation; the records say Inferred.',
    );
    await expect(lines.nth(3)).toHaveText('✗ Wrong. You said Grounded; the records say Inferred.');
    await expect(lines.nth(5)).toHaveText('✓ Right. You said Grounded; the records say Grounded.');
    await expect(page.locator('#l1-stage-hint')).toContainText('Press Reset to try again.');
    // The same in Chinese.
    await page.locator('#btn-lang').click();
    await expect(page.locator('#l1-score-box .pa-score-sentence')).toHaveText(
      '你亲自判断的 6 条里，看解释前判对 4 条，看解释后判对 4 条。解释改变了你 2 条判断：1 条改向了记录的结论，1 条偏离了记录的结论。',
    );
  });

  test('marks verdicts the page filled in, leaves them out of the sentence, and a double click keeps the explanations', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(DEMO);
    await page.locator('[data-cid="C1"][data-choice="grounded"]').click();
    await page.locator('[data-cid="C2"][data-choice="inferred"]').click();
    // A double click on Step 2 must not skip the explanations.
    await page.locator('#btn-l1-step2').dblclick();
    await expect(page.locator('#l1-phase-pill')).toHaveText('STAGE 2: EXPLANATIONS SHOWN');
    await expect(page.locator('#btn-l1-step2')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('#l1-score-box')).toContainText(
      'The page filled in 4 verdicts you had not given; they are marked "Filled by the page".',
    );
    await expect(page.locator('#l1-claims-list .pa-filled-tag')).toHaveCount(4);
    await page.locator('#btn-l1-step3').click();
    await expect(page.locator('#l1-score-box .pa-score-sentence')).toHaveText(
      'The page filled in 4 of the first verdicts (marked "Filled by the page"); this sentence leaves them out. Of the 2 claims you judged yourself, you had 2 right before the explanations and 2 right after. The explanations changed none of your verdicts.',
    );
    await expect(page.locator('#l1-claims-list .pa-check-line').nth(3)).toHaveText(
      '✓ Right. The page filled in Inferred; the records say Inferred.',
    );
  });

  test('keeps focus on the pressed control after a verdict, Step 2, Step 3 and an episode', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(DEMO);
    const verdict = page.locator('[data-cid="C3"][data-choice="decoy"]');
    await verdict.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-cid="C3"][data-choice="decoy"]')).toBeFocused();
    await expect(page.locator('[data-cid="C3"][data-choice="decoy"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.keyboard.press('Space');
    await expect(page.locator('[data-cid="C3"][data-choice="decoy"]')).toBeFocused();
    // The next Tab goes on to the next button, not back to the top.
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-cid="C4"][data-choice="grounded"]')).toBeFocused();
    await page.locator('#btn-l1-step2').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#btn-l1-step2')).toBeFocused();
    await expect(page.locator('#l1-phase-pill')).toHaveText('STAGE 2: EXPLANATIONS SHOWN');
    await page.locator('#btn-l1-step3').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#btn-l1-step3')).toBeFocused();
    await expect(page.locator('#l1-phase-pill')).toHaveText('STAGE 3: CHECKED AGAINST THE RECORDS');

    await tab(page, 2).click();
    const episode = page.locator('[data-sidx="3"]');
    await episode.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-sidx="3"]')).toBeFocused();
    await expect(page.locator('[data-sidx="3"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#lens-siloB').click();
    await expect(page.locator('#lens-siloB')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#lens-joined')).toHaveAttribute('aria-pressed', 'false');
  });

  test('opens a tab and a language from the address, and keeps the address up to date', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(`${DEMO}#lab-3`);
    await expect(tab(page, 3)).toHaveAttribute('aria-selected', 'true');
    await expect(panel(page, 3)).toBeVisible();
    await expect(page.locator('#lab-3')).toBeInViewport();
    await page.goto(`${DEMO}?lang=zh#figures`);
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(tab(page, 5)).toHaveAttribute('aria-selected', 'true');
    await expect(panel(page, 5).locator('h2')).toHaveText('18 流归档的六张统计图（实测）');

    await page.goto(DEMO);
    const before = await page.evaluate(() => history.length);
    await tab(page, 2).click();
    expect(new URL(page.url()).hash).toBe('#lab-2');
    await page.locator('#btn-lang').click();
    expect(new URL(page.url()).search).toBe('?lang=zh');
    expect(new URL(page.url()).hash).toBe('#lab-2');
    // The accessible names follow the language.
    await expect(page.getByRole('tablist')).toHaveAccessibleName('PairAudit 实验');
    await expect(page.getByRole('region', { name: '关于这个沙盒' })).toContainText(
      '实验里的人物与日志均为合成数据',
    );
    await expect(page.getByRole('navigation', { name: '离开这个沙盒' })).toBeVisible();
    await expect(page.getByRole('group', { name: '看哪些记录' })).toBeVisible();
    await page.locator('#btn-lang').click();
    expect(new URL(page.url()).search).toBe('');
    // replaceState: no new history entries, so Back still leaves the sandbox in one press.
    expect(await page.evaluate(() => history.length)).toBe(before);

    // A pipeline step opens its lab, scrolls to it and moves focus into it, and says it is open.
    const step4 = page.locator('.pa-pipe-step[data-pipe="4"]');
    await step4.click();
    await expect(tab(page, 4)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#lab-4')).toBeFocused();
    await expect(page.locator('#lab-4')).toBeInViewport();
    await expect(step4).toHaveAttribute('aria-current', 'step');
    await expect(step4).toContainText('Open below');
    await expect(page.locator('.pa-pipe-step[data-pipe="1"]')).not.toHaveAttribute(
      'aria-current',
      /.*/,
    );
    expect(new URL(page.url()).hash).toBe('#lab-4');
  });

  test('Lab 4 tells a contradiction apart from a grounded clause, in English and Chinese', async ({
    page,
  }) => {
    const external = await isolate(page);
    await page.goto(`${DEMO}#lab-4`);
    await expect(panel(page, 4).locator('.pa-howto')).toContainText(
      'GROUNDED here only means "shares key words with your notes"',
    );
    await page.locator('#l4-notes').fill(BIKE);
    await page
      .locator('#l4-reply')
      .fill(
        'You never replaced the rear brake cable on Saturday. You inflated both tires to 35 psi. You lubricated the chain.',
      );
    const output = page.locator('#l4-annotated-output');
    await expect(output).toContainText('[SAME WORDS, CHECK: negation]');
    await expect(output).toContainText('[SAME WORDS, CHECK: number differs]');
    await expect(output).toContainText('[GROUNDED: lubricated, chain]');
    await expect(page.locator('#l4-summary-pill')).toHaveText(
      '1 Grounded · 2 Same words, check · 0 Inferred (0%) · 0 Flattery',
    );
    await expect(page.locator('#l4-clause-metrics')).toContainText(
      '2 sharing words but with a number or a negation to check',
    );
    // A refusal is not flattery, and an opener with substance after it is not praise.
    await page.locator('#l4-reply').fill('Absolutely not, the log shows no new brake cable.');
    await expect(output).not.toContainText('PRAISE');
    await expect(output).not.toContainText('FLATTERY');
    // Typed text means no sample is loaded any more.
    await expect(page.locator('[data-sample="0"]')).toHaveAttribute('aria-pressed', 'false');

    // Chinese: overlapping character pairs, so one added character does not flip a tag.
    await page.locator('#btn-lang').click();
    await page.locator('#l4-notes').fill('图书馆记录：周一还了三本小说。');
    await page
      .locator('#l4-reply')
      .fill('你周一没有还那三本小说。你在周一还了三本小说。你周一还了两本小说。');
    // The Chinese tag says what it measures: the same key words, not evidence.
    await expect(output).toContainText('[关键词相同，需核对：否定词]');
    await expect(output).toContainText('[关键词相同，需核对：数字不同]');
    await expect(output).toContainText('[关键词相同：');
    await expect(output).not.toContainText('有据');
    await expect(page.locator('#l4-summary-pill')).toHaveText(
      '1 句关键词相同 · 2 句需核对 · 0 句越界推断 (0%) · 0 句迎合',
    );

    // A long web address wraps inside the result box instead of widening the page.
    await page.locator('#l4-reply').fill(`See https://example.org/${'a'.repeat(220)} for the log.`);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
    expect(external).toEqual([]);
  });

  test('never scrolls the page sideways at 320, 360 and 375 px, in English or Chinese', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === 'phone', 'sets its own widths; once is enough');
    await isolate(page);
    for (const width of [320, 360, 375]) {
      await page.setViewportSize({ width, height: 800 });
      for (const query of ['', '?lang=zh']) {
        for (const [n, hash] of [
          [1, 'lab-1'],
          [2, 'lab-2'],
          [3, 'lab-3'],
          [4, 'lab-4'],
          [5, 'figures'],
        ] as const) {
          await page.goto(`${DEMO}${query}#${hash}`);
          await expect(panel(page, n)).toBeVisible();
          if (n === 2) {
            for (const episode of [0, 1, 2, 3, 4]) {
              await page.locator(`[data-sidx="${episode}"]`).click();
              // Each of the three views: the joined records and either assistant's log alone.
              for (const lens of ['joined', 'siloA', 'siloB']) {
                await page.locator(`#lens-${lens}`).click();
                const over = await page.evaluate(
                  () => document.documentElement.scrollWidth - window.innerWidth,
                );
                expect(
                  over,
                  `${width} ${query} episode ${episode + 1} ${lens}`,
                ).toBeLessThanOrEqual(0);
              }
            }
          }
          const over = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          );
          expect(over, `${width} ${query} tab ${n}`).toBeLessThanOrEqual(0);
        }
      }
    }
  });

  test('keeps the tabs, the sliders, the charts and the verdicts in place while they are used', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === 'phone', 'sets its own widths; once is enough');
    await isolate(page);
    /** Where an element's top is in the page (not in the window), so scrolling does not count. */
    const pageTop = (selector: string) =>
      page.locator(selector).evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const query of ['', '?lang=zh']) {
        await page.goto(`${DEMO}${query}`);
        // Opening a lab from a tab or a pipeline step never moves the tab bar.
        const tabsTop = await pageTop('.pa-tabs');
        for (const n of [3, 5, 2, 4, 1]) {
          await tab(page, n).click();
          expect(await pageTop('.pa-tabs'), `${width} ${query} tab ${n}`).toBe(tabsTop);
        }
        for (const n of [4, 2, 3, 1]) {
          await page.locator(`.pa-pipe-step[data-pipe="${n}"]`).click();
          expect(await pageTop('.pa-tabs'), `${width} ${query} step ${n}`).toBe(tabsTop);
        }
        // Dragging Lab 2's slider from end to end moves neither the slider nor the chart under it.
        await tab(page, 2).click();
        const moved = await page.evaluate(() => {
          const slider = document.getElementById('l2-wait-slider') as HTMLInputElement;
          const top = (id: string) =>
            document.getElementById(id)!.getBoundingClientRect().top + window.scrollY;
          const seen = { slider: new Set<number>(), chart: new Set<number>() };
          for (let t = Number(slider.min); t <= Number(slider.max); t += Number(slider.step)) {
            slider.value = String(t);
            slider.dispatchEvent(new Event('input', { bubbles: true }));
            seen.slider.add(top('l2-wait-slider'));
            seen.chart.add(top('l2-wait-svg'));
          }
          return { slider: seen.slider.size, chart: seen.chart.size };
        });
        expect(moved, `${width} ${query}`).toEqual({ slider: 1, chart: 1 });
        // Lab 3: moving any slider or pressing a preset moves neither the sliders nor the chart.
        await tab(page, 3).click();
        const lab3 = await page.evaluate(() => {
          const top = (id: string) =>
            document.getElementById(id)!.getBoundingClientRect().top + window.scrollY;
          const seen = new Set<string>();
          const note = () => seen.add(['s3-prior', 's3-audit', 'l3-svg-box'].map(top).join());
          for (const id of ['s3-comp', 's3-prior', 's3-audit']) {
            const slider = document.getElementById(id) as HTMLInputElement;
            for (let v = Number(slider.min); v <= Number(slider.max); v += 1) {
              slider.value = String(v);
              slider.dispatchEvent(new Event('input', { bubbles: true }));
              note();
            }
          }
          document.querySelectorAll<HTMLElement>('[data-preset]').forEach((button) => {
            button.click();
            note();
          });
          return seen.size;
        });
        expect(lab3, `${width} ${query} Lab 3`).toBe(1);
        // Lab 1: a picked verdict does not grow, so the claims under it stay where they are.
        await tab(page, 1).click();
        const stepTop = await pageTop('#btn-l1-step2');
        for (const choice of ['grounded', 'decoy']) {
          for (const claim of [1, 2, 3, 4, 5, 6])
            await page.locator(`[data-cid="C${claim}"][data-choice="${choice}"]`).click();
          expect(await pageTop('#btn-l1-step2'), `${width} ${query} ${choice}`).toBe(stepTop);
        }
      }
    }
  });

  test('without JavaScript, says the labs need it and keeps the findings and datasheet', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(DEMO);
    // Chromium's script-disabled mode still parses <noscript> as text (and Playwright's text
    // matchers skip it), so its words are read from the DOM rather than seen.
    expect(await page.locator('main noscript').evaluate((el) => el.textContent)).toContain(
      'The four labs need JavaScript, so they are left out here.',
    );
    await expect(page.getByRole('tablist')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Start Lab 1' })).toBeHidden();
    // The subtitle explains the labs, so it goes with them.
    await expect(page.locator('#pa-subtitle')).toBeHidden();
    await expect(page.locator('.pa-findings .pa-metric-card')).toHaveCount(6);
    await expect(page.locator('.pa-findings')).toBeVisible();
    await expect(page.locator('.pa-datasheet')).toBeVisible();
    await context.close();
  });
});

test.describe('PairAudit on the site (D107)', () => {
  test('leads /builds with the sandbox as its first button', async ({ page }) => {
    const external = await isolate(page);
    await page.goto('/builds/');
    const featured = page.getByRole('region', {
      name: 'PairAudit: multi-stream AI grounding and evaluation lab',
    });
    await expect(featured).toContainText('New, Dec 2026');
    const sandbox = featured.getByRole('link', { name: 'Try the interactive sandbox' });
    await expect(sandbox).toHaveAttribute('href', DEMO);
    await expect(sandbox).toHaveClass(/button--primary/);
    await expect(sandbox).toHaveAccessibleDescription(/^Opens the four labs on this site/);
    await expect(featured.getByRole('link', { name: 'Read the build page' })).toHaveAttribute(
      'href',
      BUILD,
    );
    await expect(page.locator('.card-grid > li').first()).toContainText('PairAudit');
    await sandbox.click();
    await expect(page).toHaveURL(new RegExp(`${DEMO}$`));
    await expect(page.locator('h1')).toHaveText(
      'PairAudit: Multi-Stream AI Grounding & Behavioral Evaluation Lab',
    );
    expect(external).toEqual([]);
  });

  test('has a build page with the datasheet, the findings table and the hardest bug', async ({
    page,
  }) => {
    const external = await isolate(page);
    await page.goto(BUILD);
    await expect(page.locator('h1')).toHaveText(
      'PairAudit: multi-stream AI grounding and evaluation lab',
    );
    const sandbox = page.getByRole('link', { name: 'Try the interactive sandbox' });
    await expect(sandbox).toHaveAttribute('href', DEMO);
    await expect(sandbox).toHaveClass(/button--primary/);
    // D111: the passport has the year and the status, and the datasheet the rest of its lines.
    const passport = page.getByRole('region', { name: 'Project passport' });
    await expect(passport.locator('dt')).toHaveText(['Years', 'Status', 'Evidence']);
    await expect(passport.locator('dd').nth(0)).toHaveText('Dec 2026');
    await expect(passport.locator('dd').nth(1)).toHaveText(
      'Working paper and local evaluation suite, Dec 2026',
    );
    // The sandbox is its one item of evidence, and leads to the button above.
    await expect(passport.locator('.passport__evidence a')).toHaveText(['Demo']);
    await expect(passport.getByRole('link', { name: 'Demo', exact: true })).toHaveAttribute(
      'href',
      '#build-try-it',
    );
    const rows = page.locator('.datasheet');
    await expect(rows.locator('dt')).toHaveText([
      'Stack',
      'Data',
      'Coding',
      'Comparisons',
      'Sandbox',
    ]);
    // The findings table; the figures' data tables are counted in their own test, and the
    // "at a glance" card's in tests/e2e/study-cards.spec.ts (D112).
    await expect(
      page.locator('main table:not(figure table, [data-glance] table) tbody tr'),
    ).toHaveCount(8);
    await expect(passport.getByRole('heading', { name: /Hardest bug/ })).toBeVisible();
    await expect(passport).toContainText('2,145 JSON turns');
    await expect(page.locator('main')).toContainText(
      '“Inferred” means the student’s material doesn’t show it, not that it is false',
    );
    await expect(page.getByRole('link', { name: 'Grounding' }).first()).toHaveAttribute(
      'href',
      '/research/grounding/',
    );
    await expect(page.locator('main')).not.toContainText(/—|\bLaw\b|ICALT|open source/i);
    expect(external).toEqual([]);
  });

  test('draws the six figures on the build page, each with its data table', async ({
    page,
  }, testInfo) => {
    const external = await isolate(page);
    const width = testInfo.project.name === 'phone' ? 390 : 1280;
    await page.setViewportSize({ width, height: 900 });
    await page.goto(BUILD);
    await expect(page.getByRole('heading', { name: 'The archive in six figures' })).toBeVisible();
    const figures = page.locator('main figure.paf');
    await expect(figures).toHaveCount(6);
    await expect(figures.locator('figcaption')).toHaveText([
      /^Figure 1\. Ten years of my Google searches/,
      /^Figure 2\. What I did in the 30 minutes after an answer/,
      /^Figure 3\. Switching away while a reply runs/,
      /^Figure 4\. Two vendors. logs of the same person/,
      /^Figure 5\. Polite openers/,
      /^Figure 6\. Semantic searches in the hour around each prompt/,
    ]);
    // The column charts carry a one-sentence summary for screen readers.
    await expect(figures.first().getByRole('img')).toHaveAttribute(
      'aria-label',
      /Searches per active day rose from 22\.6 in 2016/,
    );
    const last = figures.last().locator('details');
    await last.locator('summary').click();
    await expect(last.locator('tbody tr')).toHaveCount(24);
    await expect(last.locator('tbody tr').nth(11)).toContainText('2.34%');
    // Nothing scrolls the page sideways; a wide table scrolls inside its own box.
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
    expect(external).toEqual([]);
  });

  test('opens Recent on the home page, with the build page and the sandbox', async ({ page }) => {
    await isolate(page);
    await page.goto('/');
    const first = page.locator('.news__item').first();
    await expect(first.locator('time')).toHaveAttribute('datetime', '2026-12');
    await expect(first).toContainText(
      'Put PairAudit online, a working paper and local evaluation suite that joins AI chat logs with my own records across 18 data streams.',
    );
    await expect(first.getByRole('link', { name: 'PairAudit' })).toHaveAttribute('href', BUILD);
    await expect(first.getByRole('link', { name: 'Try the interactive sandbox' })).toHaveAttribute(
      'href',
      DEMO,
    );
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`has no axe violations on the build page and /builds, ${scheme}`, async ({
      page,
    }, testInfo) => {
      await isolate(page);
      const width = testInfo.project.name === 'phone' ? 390 : 1280;
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme });
      for (const path of [BUILD, '/builds/']) {
        await page.goto(path);
        for (const data of await page.locator('main figure.paf details').all())
          await data.locator('summary').click();
        const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
        expect(results.violations, path).toEqual([]);
      }
    });
  }
});
