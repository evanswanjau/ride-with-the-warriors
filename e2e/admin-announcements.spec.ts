/**
 * Announcements in the admin (2027): the panel, the previews, the switch, "thank you" and the Everyone group.
 * Nothing here sends to everyone: 2027 registration is not open while the switch is on, and "thank you" is
 * answered by the test, because a real one can go only once.
 */
import type { Page, Request } from '@playwright/test';
import { test, expect } from './fixtures';
import { ensureTeaser2027Event, patch2027, rideDayAhead } from './helpers';

const API = process.env.E2E_API_URL ?? 'http://localhost:4100/api/v1';
const OPENING = 'The opening-day message goes out to everyone in about 15 minutes.';
const DAY = 86_400_000;

type Event = Record<string, unknown> & { year: number };

async function logIn(page: Page, path = '/admin/events?year=2027') {
    await page.goto(path);
    await page.getByPlaceholder('Enter email address').fill('admin@ridewithwarriors.com');
    await page.getByPlaceholder('••••••••').fill('Password@123');
    await page.locator('button[type="submit"]').click();
}

/** Shows 2027 with other values, without saving them. */
const show2027 = (page: Page, values: Record<string, unknown>) => page.route('**/api/v1/admin/events', async route => {
    const answer = await route.fetch();
    const { events } = await answer.json() as { events: Event[] };
    await route.fulfill({ response: answer, json: { events: events.map(e => (e.year === 2027 ? { ...e, current: true, ...values } : { ...e, current: false })) } });
});

/** The list as the server would answer it. Returns what can be changed on the way. */
async function showList(page: Page, sentAt: Partial<Record<'opening' | 'fewPlaces' | 'thanks', string | null>> = {}) {
    const items = (['opening', 'fewPlaces', 'thanks'] as const).map(kind => ({ kind, sentAt: sentAt[kind] ?? null, emails: 4, sms: 3 }));
    await page.route('**/api/v1/admin/announcements?*', route => route.fulfill({ json: { on: true, items } }));
    return items;
}

/** Every call to the announcements, and every change of the event. */
function calls(page: Page) {
    const made: Request[] = [];
    page.on('request', r => { if (r.method() !== 'OPTIONS' && (r.url().includes('/admin/announcements') || r.method() === 'PATCH')) made.push(r); });
    return { all: made, posts: () => made.filter(r => r.method() === 'POST').length };
}

const panel = (page: Page) => page.getByRole('region', { name: 'Announcements' });
const row = (page: Page, name: string) => panel(page).getByRole('listitem').filter({ has: page.getByRole('heading', { name }) });
const form = (page: Page) => page.getByRole('region', { name: 'Dates, prices and limits' });
const choice = (page: Page, name: 'On' | 'Off') => form(page).getByRole('group', { name: 'Automatic announcements' }).getByRole('radio', { name, exact: true });
const wrote = (page: Page) => panel(page).getByText('if it went out now').first();

test.describe.configure({ mode: 'serial' });
test.beforeAll(async ({ request }) => {
    await ensureTeaser2027Event(request, API);
    await patch2027(request, { announcementsOn: false, registrationOpensAt: null, registrationClosesAt: new Date(Date.now() + 60 * DAY).toISOString(), date: rideDayAhead() });
});
test.afterAll(async ({ request }) => {
    await patch2027(request, { announcementsOn: false });
    await ensureTeaser2027Event(request, API);
});

test('the panel shows the three announcements, and a preview sends nothing', async ({ page }) => {
    const made = calls(page);
    await logIn(page);
    await expect(wrote(page)).toBeVisible();
    await expect(panel(page).getByRole('listitem')).toHaveCount(3);
    await expect(panel(page)).toContainText('Automatic announcements are off.');
    await expect(row(page, 'Registration is open')).toContainText('Off. If you switch it on: 15 minutes after registration opens');
    await expect(row(page, 'Registration is open')).toContainText(/\d+ emails? and \d+ SMS if it went out now/);
    await expect(row(page, 'Few places left')).toContainText('Off. If you switch it on: at 80% of the rider limit, or 7 days before closing');
    await expect(row(page, 'Thank you')).toContainText('When you press Send, after the ride');
    await expect(row(page, 'Thank you')).toContainText('You can send it after the ride day');
    await expect(row(page, 'Thank you').getByRole('button', { name: 'Send: Thank you' })).toBeDisabled();
    await expect(panel(page).getByRole('button', { name: /^Send/ })).toHaveCount(1);

    await row(page, 'Registration is open').getByRole('button', { name: /Preview/ }).click();
    const window = page.getByRole('dialog', { name: 'Preview: Registration is open' });
    await expect(window).toContainText('Nothing is sent.');
    await expect(window).toContainText('registration for RWTW 2027 is open');
    await expect(window).toContainText('Hi Jane');
    await expect(window.locator('iframe')).toHaveAttribute('sandbox', '');
    await expect(window.frameLocator('iframe').locator('body')).toContainText('Jane');
    // Not cut off at the foot of the window.
    await expect(window.getByRole('button', { name: 'Close' }).last()).toBeInViewport({ ratio: 1 });
    await window.getByRole('button', { name: 'Close' }).last().click();

    // Either of the two may go out, so both can be read.
    await row(page, 'Few places left').getByRole('button', { name: /Preview/ }).click();
    const few = page.getByRole('dialog', { name: 'Preview: Few places left' });
    await expect(few.locator('iframe')).toBeVisible();
    const first = await few.locator('.ui-facts').innerText();
    await few.getByRole('radio', { name: 'One week left' }).check();
    await expect(few).toContainText('Goes out 7 days before closing.');
    await expect(few.getByRole('button', { name: 'Close' }).last()).toBeInViewport({ ratio: 1 });
    await expect(few.locator('.ui-facts')).toBeVisible();
    expect(await few.locator('.ui-facts').innerText()).not.toBe(first);
    expect(made.posts()).toBe(0);
    expect(made.all.every(r => r.url().includes('year=2027'))).toBe(true);
});

test('the switch warns before it is saved, and saves only itself', async ({ page }) => {
    const made = calls(page);
    await show2027(page, { registrationOpensAt: new Date(Date.now() - DAY).toISOString() });
    await logIn(page);
    await expect(wrote(page)).toBeVisible();
    await expect(choice(page, 'Off')).toBeChecked();
    await choice(page, 'On').check();
    await expect(form(page)).toContainText(OPENING);
    await choice(page, 'Off').check();
    await expect(form(page)).not.toContainText(OPENING);
    expect(made.all.filter(r => r.method() === 'PATCH')).toHaveLength(0);

    await page.unroute('**/api/v1/admin/events');
    await page.reload();
    await expect(wrote(page)).toBeVisible();
    await choice(page, 'On').check();
    await expect(form(page)).toContainText('The site sends the opening-day message to everyone 15 minutes after registration opens');
    await form(page).getByRole('button', { name: 'Save 2027' }).click();
    await expect(page.getByText('2027 saved.')).toBeVisible();
    expect(made.all.filter(r => r.method() === 'PATCH').map(r => r.postDataJSON())).toEqual([{ announcementsOn: true }]);
    await expect(panel(page)).toContainText('Automatic announcements are on');
    await expect(row(page, 'Registration is open').getByRole('paragraph')).toHaveText('15 minutes after registration opens');
    await page.reload();
    await expect(choice(page, 'On')).toBeChecked();
});

test('the Open registration window says who is told', async ({ page }) => {
    const closed = { registrationOpen: false, registrationState: 'upcoming', registrationOpensAt: null, registrationClosesAt: new Date(Date.now() + 30 * DAY).toISOString() };
    const open = async (values: Record<string, unknown>) => {
        await page.unroute('**/api/v1/admin/events');
        await show2027(page, { ...closed, ...values });
        await page.reload();
        await expect(wrote(page)).toBeVisible();
        await page.getByRole('main').getByRole('button', { name: 'Open registration' }).click();
        return page.getByRole('dialog', { name: 'Open registration for 2027?' });
    };
    await showList(page);
    await logIn(page);
    await expect(page.locator('.ad-page-title')).toHaveText('Events');
    const on = await open({ announcementsOn: true });
    await expect(on).toContainText('The opening-day message goes out after 15 minutes.');
    await expect(on).toContainText('It closes by itself on');
    await expect(on).not.toContainText('is removed');
    await expect(await open({ announcementsOn: false })).toContainText('Announcements are off, so nobody is told.');

    await page.unroute('**/api/v1/admin/announcements?*');
    await showList(page, { opening: new Date(Date.now() - 9 * DAY).toISOString() });
    const again = await open({ announcementsOn: true });
    await expect(again).toContainText('The opening-day message has already gone out.');
    await expect(again).not.toContainText('goes out after 15 minutes');

    // Queued yesterday: what was held back goes out again.
    await page.unroute('**/api/v1/admin/announcements?*');
    await showList(page, { opening: new Date(Date.now() - DAY / 2).toISOString() });
    await expect(await open({ announcementsOn: true })).toContainText(/If some messages were held back, they (go out straight away|wait until 08:00)\./);

    await page.unroute('**/api/v1/admin/events');
    await show2027(page, { announcementsOn: true, registrationOpen: true });
    await page.reload();
    await page.getByRole('main').getByRole('button', { name: 'Close registration' }).click();
    await expect(page.getByRole('dialog')).toContainText('Announcements that are still waiting are held back too.');
});

test('what was sent is asked again while the page stays open', async ({ page }) => {
    const values: Record<string, unknown> = { announcementsOn: true, registrationOpen: true, registrationOpensAt: new Date(Date.now() - DAY).toISOString(), registrationClosesAt: null };
    let event: Event | undefined;
    await page.route('**/api/v1/admin/events', async route => {
        const answer = await route.fetch();
        const { events } = await answer.json() as { events: Event[] };
        event = { ...events.find(e => e.year === 2027)!, current: true, ...values };
        await route.fulfill({ response: answer, json: { events: [event] } });
    });
    await page.route('**/api/v1/admin/events/2027/registration/close', route => {
        Object.assign(values, { registrationOpen: false, registrationClosesAt: new Date().toISOString() });
        return route.fulfill({ json: { event: { ...event, ...values } } });
    });
    const items = await showList(page);
    await logIn(page);
    await expect(wrote(page)).toBeVisible();

    // Sent while the page was open: closing asks again.
    items[0].sentAt = new Date(Date.now() - DAY / 2).toISOString();
    await page.getByRole('main').getByRole('button', { name: 'Close registration' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Close registration' }).click();
    await expect(row(page, 'Registration is open')).toContainText('Started going out');

    // And so does the window that opens registration.
    const button = page.getByRole('main').getByRole('button', { name: 'Open registration' });
    const window = page.getByRole('dialog', { name: 'Open registration for 2027?' });
    items[0].sentAt = null;
    await button.click();
    await expect(window).toContainText('The opening-day message goes out after 15 minutes.');
    await window.getByRole('button', { name: 'Leave it' }).click();
    items[0].sentAt = new Date(Date.now() - DAY / 2).toISOString();
    await button.click();
    await expect(window).toContainText('The opening-day message has already gone out.');
    await expect(window).toContainText('If some messages were held back');
    await window.getByRole('button', { name: 'Leave it' }).click();

    // No answer: it does not go on with the old one.
    await page.route('**/api/v1/admin/announcements?*', route => route.fulfill({ status: 500, json: { error: { code: 'X', message: 'No answer' } } }));
    await button.click();
    await expect(panel(page)).toContainText('No answer');
    await expect(window).toContainText('The opening-day message goes out after 15 minutes, if it has not gone out yet.');
    await window.getByRole('button', { name: 'Leave it' }).click();

    // The switch in the form asks again too.
    const asked = page.waitForRequest(/\/admin\/announcements\?/);
    await choice(page, 'Off').check();
    await asked;
    await expect(form(page).getByRole('status')).toContainText('Nobody is told');
});

test('"thank you" asks first, goes once, and a refusal is shown', async ({ page }) => {
    const made = calls(page);
    await show2027(page, { announcementsOn: false, date: new Date(Date.now() - 3 * DAY).toISOString().slice(0, 10) });
    const items = await showList(page);
    let release = () => {};
    const held = new Promise<void>(done => { release = done; });
    let refuse = true;
    await page.route('**/api/v1/admin/announcements/thanks/send?*', async route => {
        if (refuse) return route.fulfill({ status: 409, json: { error: { code: 'MESSAGING_OFF', message: 'Messages are switched off on this server, so nothing was sent.' } } });
        await held;
        items[2].sentAt = new Date().toISOString();
        return route.fulfill({ json: { emails: 4, sms: 3 } });
    });
    await logIn(page);
    await expect(panel(page)).toContainText('Automatic announcements are off.');
    await expect(panel(page)).not.toContainText('Turn them on');
    const send = row(page, 'Thank you').getByRole('button', { name: 'Send: Thank you' });
    await send.click();
    const window = page.getByRole('dialog', { name: 'Send “Thank you”?' });
    await expect(window).toContainText('Check that the results and photos are on the website first.');
    await expect(window).toContainText('It cannot be stopped or sent again.');
    await expect(window.locator('.ui-facts')).toHaveText(/Emails4SMS3/);
    await window.getByRole('button', { name: 'Not yet' }).click();
    await expect(window).toHaveCount(0);
    expect(made.posts()).toBe(0);

    await send.click();
    await window.getByRole('button', { name: 'Send “Thank you”' }).click();
    await expect(window).toContainText('Messages are switched off on this server, so nothing was sent.');
    expect(made.posts()).toBe(1);

    refuse = false;
    await window.getByRole('button', { name: 'Send “Thank you”' }).dblclick();
    await expect(window.getByRole('button', { name: 'Please wait…' })).toBeDisabled();
    release();
    await expect(page.getByText('“Thank you” is queued: 4 emails and 3 SMS.')).toBeVisible();
    expect(made.posts()).toBe(2);
    await expect(row(page, 'Thank you')).toContainText('Queued ');
    await expect(send).toHaveCount(0);
});

test('without the Messages area there is no panel and nothing is asked', async ({ page }) => {
    const made = calls(page);
    for (const path of ['login', 'me']) {
        await page.route(`**/api/v1/admin/auth/${path}`, async route => {
            const answer = await route.fetch();
            const body = await answer.json() as { admin: Record<string, unknown> };
            await route.fulfill({ response: answer, json: { ...body, admin: { ...body.admin, role: 'admin', areas: ['events'] } } });
        });
    }
    await logIn(page);
    await expect(form(page)).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expect(panel(page)).toHaveCount(0);
    expect(made.all).toHaveLength(0);
});

test('"Everyone" is a group in Messages, with who unsubscribed and the stop link', async ({ page }) => {
    await page.route('**/api/v1/admin/email/recipients', async route => {
        const answer = await route.fetch();
        await route.fulfill({ response: answer, json: { ...await answer.json(), optedOutCount: 2 } });
    });
    await logIn(page, '/admin/communications?year=2027');
    await page.getByRole('radio', { name: 'Everyone' }).click();
    await expect(page.getByText('Every email and phone number we have, once each, without admins and people who unsubscribed.')).toBeVisible();
    await expect(page.getByText('2 emails left out: unsubscribed.')).toBeVisible();
    await expect(page.getByText('Opening day')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Last name' })).toHaveCount(0);
    await page.getByRole('radio', { name: 'SMS', exact: true }).check();
    await page.getByLabel('Message').fill('Hello');
    await expect(page.getByText('A stop link is added when it is sent, so it can take one SMS more.')).toBeVisible();
    await page.getByRole('radio', { name: 'Riders', exact: true }).click();
    await expect(page.getByText('A stop link is added')).toHaveCount(0);
});
