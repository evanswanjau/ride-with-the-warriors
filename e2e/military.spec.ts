/**
 * Military entries are free when declared (no admin approval). The rider registers on a phone at
 * /military/register and confirms with no payment; the admin sees the entry in a read-only list.
 * A military draft opened at /register can become a civilian one, and a free entry refused while
 * the last places are held by other riders' prompts counts down before it can be confirmed.
 */
import { devices, type Browser, type Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { ensure2027Event, signUp } from './helpers';
import { chooseCircuit, fillRider } from './registerFlow';

const run = Date.now().toString().slice(-7);

/** A phone rider's military entry, up to the review page. */
async function militaryEntry(page: Page, firstName: string, n: number) {
    const email = `military-${n}-${run}@test.local`;
    await signUp(page, email, email, { firstName, lastName: 'Soldier' }, '/military/register');
    await expect(page).toHaveURL(/\/military\/register\/circuit$/);
    await expect(page.getByRole('radio', { name: 'FAMILY FUN RIDE' })).toHaveCount(0);
    await chooseCircuit(page, 'RECON CIRCUIT', 'Individual Entry');
    await page.getByRole('button', { name: '+ Add the rider' }).click();
    const form = page.getByRole('region', { name: 'Add the rider' });
    await fillRider(form, { firstName, lastName: 'Soldier', idNumber: `${run}${n}`, dob: '1990-09-09', gender: 'male', email, phone: `0717${run.slice(-5)}${n}` }, { military: true });
    await form.getByRole('button', { name: 'Add rider' }).click();
    await page.getByRole('button', { name: 'Review', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Review Registration' })).toBeVisible();
}

/** An admin on a laptop, on the 2027 Registrations page. */
async function adminPage(browser: Browser) {
    const ctx = await browser.newContext({ ...devices['Desktop Chrome'] });
    const admin = await ctx.newPage();
    await admin.goto('/admin/registrations?year=2027');
    await admin.getByPlaceholder('Enter email address').fill('admin@ridewithwarriors.com');
    await admin.getByPlaceholder('••••••••').fill('Password@123');
    await admin.locator('button[type="submit"]').click();
    return { admin, panel: admin.getByRole('region', { name: 'Military entries' }), close: () => ctx.close() };
}

test.beforeAll(async ({ request }) => {
    await ensure2027Event(request);
});

test('a military entry is free with no approval; the admin sees it in a read-only list', async ({ page, browser }) => {
    await militaryEntry(page, 'Kiprono', 1);
    await expect(page.getByRole('region', { name: 'Waiting for approval' })).toHaveCount(0);
    await expect(page.getByText('Military entry: no payment.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Confirm entry' })).toBeEnabled();

    // The account sends the free entry to its review step, not to a payment page that would refuse it.
    await page.goto('/account');
    const card = page.getByRole('article').filter({ hasText: 'Kiprono' }).first();
    await expect(card.getByRole('link', { name: 'Confirm entry' })).toBeVisible();
    await expect(card.getByRole('link', { name: /Pay KES/ })).toHaveCount(0);
    await card.getByRole('link', { name: 'Confirm entry' }).click();
    await expect(page).toHaveURL(/\/military\/register\/review$/);
    await page.getByRole('button', { name: 'Confirm entry' }).click();
    await expect(page.getByRole('heading', { name: /You're In!/ })).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.sx-subtitle')).toContainText('Ride With The Warriors 2027');

    const { panel, close } = await adminPage(browser);
    await expect(panel.getByText('Kiprono Soldier').first()).toBeVisible({ timeout: 20_000 });
    await expect(panel.getByRole('button', { name: /Approve|Reject/ })).toHaveCount(0);
    await close();
});

test('a military entry opened at /register can be turned into a civilian one', async ({ page }) => {
    await militaryEntry(page, 'Wekesa', 4);
    await page.goto('/register/review');
    const military = page.getByRole('region', { name: 'Military entry' });
    await military.getByRole('button', { name: 'Register as a civilian instead' }).click();
    await expect(military).toHaveCount(0);
    await expect(page.getByText('KES 0')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Continue to payment' })).toBeEnabled();
    // The rider's rank and service are gone too.
    await page.reload();
    await expect(page.getByRole('region', { name: 'Military entry' })).toHaveCount(0);
});

test('a free entry refused while the last places are held counts down before it can be confirmed', async ({ page }) => {
    await militaryEntry(page, 'Chebet', 3);
    // The server's answer when other riders' prompts hold the last places (tested on the server).
    await page.route('**/entries/draft/confirm', route => route.fulfill({
        status: 409,
        json: { error: { code: 'PLACES_HELD', message: 'All the places left are being paid for right now. If a payment does not go through, a place frees up: try again in a few minutes.', details: { retryAfterSeconds: 95 } } },
    }));
    await page.getByRole('button', { name: 'Confirm entry' }).click();
    await expect(page.getByText(/All the places left are being paid for right now/)).toBeVisible();
    await expect(page.getByRole('button', { name: /Try again in 1:3\d/ })).toBeDisabled();
});
