/**
 * Browser tests never reach the real Google Analytics account, admin pages included.
 *
 * - `noAnalytics` goes in the `use` of every Playwright config: the browser cannot find Google's
 *   analytics addresses at all, whatever page, window or service worker asks.
 * - `test` fails a test when an analytics address answered all the same, in any window it opened.
 *   Specs take `test` from here or from fixtures.ts; eslint.config.js refuses Playwright's own.
 *
 * The site itself asks for Google only on the live address (src/analytics.ts); this also covers tests
 * that pretend to be there (analytics.spec.ts).
 */
import { test as base, type BrowserContext } from '@playwright/test';

const DOMAINS = ['google-analytics.com', 'googletagmanager.com', 'analytics.google.com', 'doubleclick.net'];

export const isAnalytics = (url: string) => {
    const { hostname } = new URL(url);
    return DOMAINS.some(d => hostname === d || hostname.endsWith(`.${d}`));
};

export const noAnalytics = {
    launchOptions: { args: [`--host-resolver-rules=${DOMAINS.flatMap(d => [`MAP ${d} ~NOTFOUND`, `MAP *.${d} ~NOTFOUND`]).join(', ')}`] },
};

export const test = base.extend<{ analyticsStaysOff: void }, { analyticsAnswers: string[] }>({
    // Every window of the worker's browser, also those a test opens with browser.newContext().
    analyticsAnswers: [async ({ browser }, provide) => {
        const answers: string[] = [];
        const watch = (context: BrowserContext) => context.on('response', r => { if (isAnalytics(r.url())) answers.push(`${r.request().method()} ${r.url().slice(0, 120)}`); });
        const newContext = browser.newContext.bind(browser);
        browser.newContext = async options => {
            const context = await newContext(options);
            watch(context);
            return context;
        };
        await provide(answers);
        browser.newContext = newContext;
    }, { scope: 'worker', auto: true }],

    analyticsStaysOff: [async ({ analyticsAnswers }, provide) => {
        analyticsAnswers.length = 0;
        await provide();
        base.expect(analyticsAnswers, 'this test reached the real Google Analytics').toEqual([]);
    }, { auto: true }],
});
