/**
 * Google Analytics counts public pages of the live site only. The live address is answered by the
 * built site here, and Google's script by a stand-in that notes what it would send: nothing leaves.
 * On the build, not the dev server: React runs effects twice in development, so views would double.
 */
import { expect, type BrowserContext, type Page } from '@playwright/test';
import { isAnalytics, test } from '../e2e/noAnalytics';

const LIVE = 'https://airbornefraternity.org';

/** A window where the live address shows the built site; `asked` lists its requests to Google. */
async function visitor(context: BrowserContext, baseURL: string) {
    const asked: string[] = [];
    context.on('request', r => { if (isAnalytics(r.url())) asked.push(r.url()); });
    await context.route(`${LIVE}/**`, async route => {
        const url = new URL(route.request().url());
        await route.fulfill({ response: await route.fetch({ url: `${baseURL}${url.pathname}${url.search}` }) });
    });
    return { page: await context.newPage(), asked };
}

/** Like gtag.js: takes what waits in dataLayer, notes scrolls and clicks, and heeds the off switch. */
const googleStandIn = (page: Page) => page.evaluate(() => {
    const w = window as unknown as Record<string, unknown> & { dataLayer: IArguments[]; sent: string[] };
    w.sent = [];
    const send = (what: string) => { if (w['ga-disable-G-HY5HLFK1QL'] !== true) w.sent.push(`${what} ${location.pathname}`); };
    const take = (a: IArguments) => { if (a[0] === 'event') send(String(a[1])); };
    [...w.dataLayer].forEach(take);
    w.dataLayer.push = (...all) => { all.forEach(take); return 0; };
    for (const e of ['click', 'scroll']) window.addEventListener(e, () => send(e), true);
});
const sent = (page: Page) => page.evaluate(() => (window as unknown as { sent: string[] }).sent);
/** Moves inside the app, as a link does, without loading the page again. */
const goInside = (page: Page, path: string) => page.evaluate(p => {
    history.pushState({}, '', p);
    window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
}, path);

test('the live site: public pages count, and going into admin turns everything off', async ({ browser, baseURL }) => {
    const { page, asked } = await visitor(await browser.newContext(), baseURL!);
    await page.goto(`${LIVE}/about`);
    await expect(page.locator('h1').first()).toBeVisible();
    expect(asked).toEqual([]);
    await page.keyboard.press('Tab');
    await expect.poll(() => asked.length).toBe(1);
    await googleStandIn(page);
    await expect.poll(() => sent(page)).toEqual(['page_view /about']);

    await goInside(page, '/admin');
    await expect(page.getByPlaceholder('Enter email address')).toBeVisible();
    await page.getByPlaceholder('Enter email address').click();
    await page.evaluate(() => window.dispatchEvent(new Event('scroll')));
    expect((await sent(page)).filter(s => s.includes('admin'))).toEqual([]);

    await goInside(page, '/faqs');
    await expect.poll(async () => (await sent(page)).filter(s => s.startsWith('page_view'))).toEqual(['page_view /about', 'page_view /faqs']);
    await page.context().close();
});

test('the live site: a visit that starts in admin asks for nothing until a public page', async ({ browser, baseURL }) => {
    const { page, asked } = await visitor(await browser.newContext(), baseURL!);
    await page.goto(`${LIVE}/admin`);
    await page.getByPlaceholder('Enter email address').click();
    await page.waitForTimeout(5500);
    expect(asked).toEqual([]);

    await goInside(page, '/faqs');
    await expect.poll(() => asked.length).toBe(1);
    await googleStandIn(page);
    expect(await sent(page)).toEqual(['page_view /faqs']);
    await page.context().close();
});
