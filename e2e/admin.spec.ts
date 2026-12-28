/** Admin can log in, use every page and export. Login from server/prisma/seed.ts; data from seed-demo.ts. */
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

const API = process.env.E2E_API_URL ?? 'http://localhost:4100/api/v1';

// The seed's data is 2026. Other specs may already have started 2027 (then the current event),
// so most tests ask for 2026 in the address.
async function logIn(page: Page, path = '/admin?year=2026') {
    await page.goto(path);
    await page.getByPlaceholder('Enter email address').fill('admin@ridewithwarriors.com');
    await page.getByPlaceholder('••••••••').fill('Password@123');
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('.ad-page-title')).toBeVisible({ timeout: 20_000 });
}

const nav = (page: Page, label: string) => page.locator('.ad-sidebar').getByRole('link', { name: label, exact: true }).click();

test('admin logs in, sees totals and finds a 2026 rider', async ({ page }) => {
    await logIn(page);
    await nav(page, 'Registrations');
    await page.getByPlaceholder(/^Search/).fill('Amina');
    await expect(page).toHaveURL(/search=Amina/); // the list follows once typing stops
    await page.getByRole('link', { name: 'Amina Wanjiru' }).first().click();
    await expect(page).toHaveURL(/\/admin\/registrations\/[\w-]+/);
    await expect(page.getByRole('heading', { name: 'Amina Wanjiru' })).toBeVisible();
});

test('every admin page opens on its own address without an error', async ({ page }) => {
    await logIn(page);
    const pages: [string, string, RegExp][] = [
        ['Analytics', 'analytics', /Analytics/],
        ['Registrations', 'registrations', /Registrations/],
        ['Check-in', 'checkin', /Check-in/],
        ['Waiting list', 'waitlist', /Waiting list/],
        ['Raffle', 'raffle', /Raffle tickets/],
        ['Payments', 'payments', /Payments/],
        ['Donations', 'donations', /Donations/],
        ['Feedback', 'feedback', /Feedback/],
        ['Bibs', 'bibs', /Bibs/],
        ['Bike Hires', 'bike-hires', /Bike hires/i],
        ['Communications', 'communications', /Communications/],
        ['Sent messages', 'sent', /Sent messages/],
        ['Contact messages', 'enquiries', /Contact messages/],
        ['Referrals', 'referrals', /Referral/],
        ['Pricing', 'pricing', /Pricing|prices/i],
        ['Overview', '', /Overview/],
    ];
    for (const [label, path, title] of pages) {
        await nav(page, label);
        await expect(page).toHaveURL(new RegExp(`/admin${path ? `/${path}` : ''}\\?year=2026$`));
        await expect(page.locator('.ad-page-title')).toHaveText(title);
        await expect(page.locator('.ad-loading-overlay')).toHaveCount(0, { timeout: 20_000 });
        await expect(page.locator('.ad-error'), `${label} shows an error`).toHaveCount(0);
        await expect(page.locator('.ad-nav-btn.active')).toHaveText(label);
    }

    // A page link still works after a reload.
    await page.goto('/admin/payments');
    await expect(page.locator('.ad-page-title')).toHaveText('Payments');
});

test('the unpaid riders open from their tab; exports come from the server', async ({ page }) => {
    await logIn(page, '/admin/registrations?year=2026');
    await page.getByRole('button', { name: /^Not paid \d/ }).click();
    await expect(page).toHaveURL(/status=UNPAID/);

    const csv = page.waitForResponse(r => r.url().includes('/admin/exports/registrations.csv'));
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export' }).click();
    expect((await csv).status()).toBe(200);
    expect((await download).suggestedFilename()).toMatch(/^registrations-2026.*\.csv$/);
});

test('a message is previewed without sending anything', async ({ page }) => {
    const sent: string[] = [];
    page.on('request', r => { if (r.url().endsWith('/admin/email/bulk-send') && !r.postDataJSON()?.testMode) sent.push(r.url()); });
    await logIn(page, '/admin/communications?year=2026');
    await page.getByText('Email', { exact: true }).click();
    await page.getByLabel('Subject of the email').fill('Test');
    await page.getByLabel('Message', { exact: true }).fill('Hi {firstName}');
    await page.getByRole('button', { name: 'Preview' }).click();
    await expect(page.getByRole('button', { name: /^Send to / })).toBeVisible({ timeout: 20_000 });
    expect(sent).toEqual([]);
});

test('a contact message is answered and leaves the list', async ({ page, request }) => {
    const name = `Asker ${Date.now()}`;
    const asked = await request.post(`${API}/enquiry`, { data: { name, email: 'asker@test.local', phone: '0700000099', subject: 'Parking', message: 'Is there parking on the day?' } });
    expect(asked.ok(), await asked.text()).toBe(true);
    await logIn(page, '/admin/enquiries?year=2026');
    await expect(page.getByText(name)).toBeVisible();
    await page.getByRole('button', { name: `Mark the message of ${name} answered` }).click();
    await expect(page.getByText(`Message of ${name} marked as answered.`)).toBeVisible();
    await page.getByRole('button', { name: 'Answered', exact: true }).click();
    await expect(page.getByRole('listitem').filter({ hasText: name })).toContainText('Answered');
});

test('the year switcher keeps the year in the address and lists follow it', async ({ page, request }) => {
    const current = (await (await request.get(`${API}/events/current`)).json()).event.year;
    await logIn(page, '/admin');
    const select = page.getByLabel('Event year');
    await expect(select).toHaveValue(String(current)); // without ?year: the current event
    await select.selectOption('2026');
    await expect(page).toHaveURL(/\/admin\?year=2026$/);

    const listed = page.waitForRequest(r => r.url().includes('/admin/registrations?') && r.url().includes('year=2026'));
    await nav(page, 'Registrations');
    await expect(page).toHaveURL(/\/admin\/registrations\?year=2026$/);
    await listed;
    await expect(page.locator('.ad-tr').first()).toBeVisible({ timeout: 20_000 });

    // A year with no event or entries, from a link: the year stays when moving between pages.
    await page.goto('/admin/registrations?year=2030');
    await expect(select).toHaveValue('2030');
    await expect(page.getByText(/^No (one|riders|registrations)/)).toBeVisible({ timeout: 20_000 });
    await nav(page, 'Raffle');
    await expect(page).toHaveURL(/\/admin\/raffle\?year=2030$/);
    await expect(page.getByText(/^No (raffle )?tickets/)).toBeVisible({ timeout: 20_000 });

    // Choosing a year in the header reloads the page for it.
    await select.selectOption('2026');
    await expect(page).toHaveURL(/\/admin\/raffle\?year=2026$/);
    await expect(page.locator('.ad-tr').first()).toBeVisible({ timeout: 20_000 });

    const csv = page.waitForResponse(r => r.url().includes('/admin/exports/raffle.csv?year=2026'));
    await page.getByRole('button', { name: 'Export' }).click();
    expect((await csv).status()).toBe(200);
});

test('totals, payments, referrals and feedback ask the server for the chosen year', async ({ page }) => {
    const asked = (path: string) => page.waitForRequest(r => r.url().includes(path) && r.url().includes('year=2026'));
    const dashboard = asked('/admin/dashboard');
    await logIn(page);
    await dashboard;
    for (const [label, path] of [['Payments', '/admin/payments'], ['Referrals', '/admin/referrals'], ['Feedback', '/admin/feedback'], ['Donations', '/admin/donations']] as const) {
        const request = asked(path);
        await nav(page, label);
        await request;
    }
});
