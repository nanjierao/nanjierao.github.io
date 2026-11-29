import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// Claude Code cloud sessions ship a pre-installed Chromium that may not match this
// project's Playwright version; use it when present (see the session notes in CLAUDE.md).
const PREINSTALLED_CHROMIUM = '/opt/pw-browsers/chromium';
const launchOptions = existsSync(PREINSTALLED_CHROMIUM)
  ? { executablePath: PREINSTALLED_CHROMIUM }
  : {};

// The preview server's port: 4321, or E2E_PORT to run beside another server on this machine.
const PORT = Number(process.env.E2E_PORT ?? 4321);
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    launchOptions,
    // Every visit draws one of three backgrounds at random (D80). The tests see the site on
    // Plain, as a visitor who chose it would, so results do not vary from run to run;
    // tests/e2e/ambience.spec.ts sets its own.
    storageState: {
      cookies: [],
      origins: [
        { origin: new URL(baseURL).origin, localStorage: [{ name: 'ambience', value: 'plain' }] },
      ],
    },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], launchOptions } },
    { name: 'phone', use: { ...devices['Pixel 7'], launchOptions } },
  ],
  // Tests run against the production build: run `npm run build` first. `--ignore-lock` keeps
  // the server in the foreground (Astro backgrounds `astro preview` when an AI agent runs it).
  webServer: {
    command: `npm run preview -- --port ${PORT} --ignore-lock`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
