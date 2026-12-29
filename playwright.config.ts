/**
 * End-to-end tests against the full local stack, isolated from your dev data:
 *   client :5174 → API :4100 (database rwtw_e2e) → mock DTB :4110, email/SMS → Mailpit :8025
 *
 * Needs the server repo next to this one (../server) and Docker running:
 *   cd ../server && npm run stack:up
 *   npm run e2e            (resets rwtw_e2e, starts everything, runs the tests)
 *   npm run e2e:ui         (same, with the Playwright UI)
 *
 * E2E_CLIENT_PORT picks another client port when something else on the laptop holds 5174.
 */
import { defineConfig, devices } from '@playwright/test';
import { noAnalytics } from './e2e/noAnalytics';

const SERVER_DIR = process.env.SERVER_DIR ?? '../server';
const CLIENT_PORT = process.env.E2E_CLIENT_PORT ?? '5174';
const CLIENT_URL = `http://localhost:${CLIENT_PORT}`;

export default defineConfig({
    testDir: './e2e', // e2e-perf/ has its own config (no API needed)
    globalSetup: './e2e/global-setup.ts',
    fullyParallel: false,
    workers: 1,
    retries: process.env.CI ? 1 : 0,
    timeout: 120_000, // mail waits can take up to a minute (outbox worker runs every minute)
    expect: { timeout: 15_000 },
    reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
    use: {
        ...noAnalytics,
        baseURL: CLIENT_URL,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [
        // Registration is tested on a phone only: it uses the same 2026 riders as other specs.
        { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: /(registration|military|payment-states|payment-report)\.spec\.ts/ },
        { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /(smoke|portal|teaser|registration|military|payment-states|payment-report|unsubscribe)\.spec\.ts/ },
    ],
    webServer: [
        {
            command: 'npx tsx dev/mock-dtb/server.ts',
            cwd: SERVER_DIR,
            url: 'http://localhost:4110/__pushes',
            timeout: 180_000,
            env: { MOCK_DTB_PORT: '4110', MOCK_DTB_DELAY_MS: '500' },
            reuseExistingServer: !process.env.CI,
        },
        {
            command: 'npm run e2e:api',
            cwd: SERVER_DIR,
            url: 'http://localhost:4100/health',
            env: { WEBSITE_URL: CLIENT_URL, SITE_URL: CLIENT_URL },
            reuseExistingServer: !process.env.CI,
            timeout: 180_000,
        },
        {
            command: `npx vite --mode stack --port ${CLIENT_PORT} --strictPort`,
            url: CLIENT_URL,
            timeout: 180_000,
            env: { VITE_API_URL: 'http://localhost:4100/api/v1' },
            reuseExistingServer: !process.env.CI,
        },
    ],
});
