/** The unsubscribe link of a news message: opening it changes nothing, the buttons stop and restart the news. */
import type { APIRequestContext, Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { expectContrast, expectNoSideScroll } from './checks27';
import { ensure2027Event, linkFrom, patch2027, rideDayAhead } from './helpers';

const API = process.env.E2E_API_URL ?? 'http://localhost:4100/api/v1';

/** Sends a real news email (to the people who asked to be told) and returns the new reader's link. */
async function newsLink(request: APIRequestContext) {
    await ensure2027Event(request);
    // After the ride, people who ask to be told are kept under another year.
    await patch2027(request, { date: rideDayAhead() });
    const email = `stop-${Date.now()}@example.com`;
    const asked = await request.post(`${API}/notify`, { data: { email, firstName: 'Stop' } });
    expect(asked.ok(), await asked.text()).toBe(true);

    const login = await request.post(`${API}/admin/auth/login`, { data: { email: 'admin@ridewithwarriors.com', password: 'Password@123' } });
    const headers = { Authorization: `Bearer ${(await login.json()).token}` };
    const data = { mode: 'email', targetEntity: 'notify', subject: 'News', message: 'News from the ride.' };
    const preview = await request.post(`${API}/admin/email/bulk-send`, { headers, data });
    expect(preview.ok(), await preview.text()).toBe(true);
    const { check, sendId } = await preview.json();
    const since = new Date(Date.now() - 1000);
    const sent = await request.post(`${API}/admin/email/bulk-send`, { headers, data: { ...data, testMode: false, check, sendId } });
    expect(sent.ok(), await sent.text()).toBe(true);

    const path = await linkFrom(email, since, /\/u\/[\w-]+/);
    const id = path.split('/').pop()!;
    // The link as a reader opens it: the server sends them on to the website.
    return { id, url: new URL(`/u/${id}`, API).href };
}

async function serverSaysStopped(request: APIRequestContext, id: string): Promise<boolean> {
    const res = await request.get(`${API}/unsubscribe/${id}`);
    expect(res.ok(), await res.text()).toBe(true);
    return (await res.json()).optedOut;
}

/** Every call the page makes that could change something. */
function writes(page: Page) {
    const made: string[] = [];
    page.on('request', r => { if (r.url().includes('/unsubscribe/') && !['GET', 'OPTIONS'].includes(r.method())) made.push(r.method()); });
    return made;
}

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });

let link: { id: string; url: string };
test.beforeAll(async ({ request }) => { link = await newsLink(request); });
test.afterAll(async ({ request }) => { await patch2027(request, { date: '2027-05-09' }); });

test('opening the link changes nothing; Unsubscribe stops the news and Undo starts it again', async ({ page, request }) => {
    const made = writes(page);
    await page.goto(link.url);
    await expect(page).toHaveURL(url => url.pathname === `/unsubscribe/${link.id}`);
    await expect(heading(page, 'Stop our news?')).toBeVisible();
    await expect(page.getByText('We will no longer send news to s***@example.com. If you enter a ride, you still get messages about your entry.')).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await page.waitForLoadState('networkidle');
    expect(made).toEqual([]);
    expect(await serverSaysStopped(request, link.id)).toBe(false);
    await expectContrast(page);
    await expectNoSideScroll(page);

    await page.getByRole('button', { name: 'Unsubscribe' }).click();
    await expect(heading(page, 'You are unsubscribed')).toBeVisible();
    await expect(heading(page, 'You are unsubscribed').locator('[tabindex]')).toBeFocused();
    await expect(page.getByText('We will no longer send news to s***@example.com.', { exact: true })).toBeVisible();
    expect(await serverSaysStopped(request, link.id)).toBe(true);
    await expectContrast(page);

    // Opened again, it shows where things stand.
    await page.reload();
    await expect(heading(page, 'You are unsubscribed')).toBeVisible();
    await expectNoSideScroll(page);
    await expect(heading(page, 'You are unsubscribed')).toBeVisible();

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(heading(page, 'Stop our news?')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Unsubscribe' })).toBeEnabled();
    expect(await serverSaysStopped(request, link.id)).toBe(false);
    expect(made).toEqual(['POST', 'DELETE']);
});

test('a failure never says unsubscribed, and the button can be pressed again', async ({ page, request }) => {
    const api = `**/api/v1/unsubscribe/${link.id}`;
    // The page cannot load: not an unknown link.
    await page.route(api, route => route.abort());
    await page.goto(`/unsubscribe/${link.id}`);
    await expect(page.getByRole('alert')).toContainText('Could not reach the server');
    await expect(page.getByText('This link does not work')).toHaveCount(0);
    await page.unroute(api);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(heading(page, 'Stop our news?')).toBeVisible();

    const button = page.getByRole('button', { name: 'Unsubscribe' });
    const failures = [
        { status: 500, body: '{"error":{"code":"INTERNAL_ERROR","message":"boom"}}' },
        { status: 200, body: '<html></html>' }, // not the server's confirmation
    ];
    for (const failure of failures) {
        await page.route(api, route => route.request().method() === 'POST' ? route.fulfill(failure) : route.fallback());
        await button.click();
        await expect(page.getByRole('alert')).toContainText('Please try again.');
        await expect(button).toBeEnabled();
        await expect(heading(page, 'Stop our news?')).toBeVisible();
        await page.unroute(api);
    }
    expect(await serverSaysStopped(request, link.id)).toBe(false);

    // Held back: the button cannot be pressed twice.
    let release = () => {};
    const held = new Promise<void>(done => { release = done; });
    await page.route(api, async route => { await held; await route.continue(); });
    await button.click();
    await expect(button).toBeDisabled();
    release();
    await expect(heading(page, 'You are unsubscribed')).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);

    // An Undo that fails changes nothing.
    await page.unroute(api);
    await page.route(api, route => route.request().method() === 'DELETE' ? route.fulfill(failures[0]) : route.fallback());
    const undo = page.getByRole('button', { name: 'Undo' });
    await undo.click();
    await expect(page.getByRole('alert')).toContainText('Please try again.');
    await expect(undo).toBeEnabled();
    await expect(heading(page, 'You are unsubscribed')).toBeVisible();
    expect(await serverSaysStopped(request, link.id)).toBe(true);
});

test('an unknown link says how to get off the list', async ({ page }) => {
    await page.goto('/unsubscribe/no-such-link');
    await expect(page.getByText('This link does not work. Email ridesupport@airbornefraternity.org and we will take you off the list.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'ridesupport@airbornefraternity.org' })).toHaveAttribute('href', 'mailto:ridesupport@airbornefraternity.org');
    await expect(page.getByRole('button')).toHaveCount(0);
});

test('the privacy policy says news can be stopped', async ({ page }) => {
    await page.goto('/privacy-policy');
    await expect(page.getByText('We may send you news about the ride. Every news message has a link to stop them.')).toBeVisible();
});
