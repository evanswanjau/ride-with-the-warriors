/**
 * Military entries wait for an admin. The rider registers on a phone at /military/register and
 * sees "Waiting for approval"; an admin approves or rejects it on the Registrations page.
 * Approved: free, the rider confirms with no payment and the decision is in the change log.
 * Rejected: the rider sees the admin's note and the normal price.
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
    await expect(page.getByRole('region', { name: 'Waiting for approval' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Confirm entry|Continue to payment/ })).toBeDisabled();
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

test('an admin approves a military entry; the rider confirms it with no payment', async ({ page, browser }) => {
    await militaryEntry(page, 'Kiprono', 1);

    const { admin, panel, close } = await adminPage(browser);
    await expect(panel.getByText(/\d+ waiting/)).toBeVisible({ timeout: 20_000 });
    await panel.getByRole('button', { name: 'Approve Kiprono Soldier' }).first().click();
    await expect(panel.getByText('Kiprono Soldier: military entry approved.')).toBeVisible();

    // The account sends the free entry to its review step, not to a payment page that would refuse it.
    await page.goto('/account');
    const card = page.getByRole('article').filter({ hasText: 'Kiprono' }).first();
    await expect(card.getByRole('link', { name: 'Confirm entry' })).toBeVisible();
    await expect(card.getByRole('link', { name: /Pay KES/ })).toHaveCount(0);
    await card.getByRole('link', { name: 'Confirm entry' }).click();
    await expect(page).toHaveURL(/\/military\/register\/review$/);
    await expect(page.getByRole('region', { name: 'Waiting for approval' })).toHaveCount(0);
    await expect(page.getByText('Military entry approved: no payment.')).toBeVisible();
    await page.getByRole('button', { name: 'Confirm entry' }).click();
    await expect(page.getByRole('heading', { name: /You're In!/ })).toBeVisible({ timeout: 30_000 });

    // The decision is in the entry's change log.
    await admin.reload();
    await admin.getByPlaceholder(/Name, team or ID/).fill('Kiprono');
    const row = admin.locator('.ad-tr').filter({ hasText: 'Kiprono Soldier' }).filter({ has: admin.getByTitle('View') });
    await row.first().getByTitle('View').click();
    await expect(admin.locator('.ad-drawer').getByText(/military entry approved/)).toBeVisible();
    await close();
});

test('an approved military entry changed afterwards waits for the organisers again', async ({ page, browser }) => {
    await militaryEntry(page, 'Chebet', 3);
    const { panel, close } = await adminPage(browser);
    await panel.getByRole('button', { name: 'Approve Chebet Soldier' }).first().click({ timeout: 20_000 });
    await expect(panel.getByText('Chebet Soldier: military entry approved.')).toBeVisible();
    await close();

    await page.reload();
    await expect(page.getByText('Military entry approved: no payment.')).toBeVisible();
    // A different circuit is a different entry: the approval no longer fits it.
    await page.goto('/military/register/circuit');
    await chooseCircuit(page, 'BLITZ CIRCUIT', 'Individual Entry');
    await page.getByRole('button', { name: 'Review', exact: true }).click();
    const waiting = page.getByRole('region', { name: 'Waiting for approval' });
    await expect(waiting).toBeVisible();
    await expect(waiting.getByText(/You changed the riders, entry type or circuit after it was approved/)).toBeVisible();
    await expect(page.getByRole('button', { name: /Confirm entry|Continue to payment/ })).toBeDisabled();
});

test('an admin rejects a military entry with a note; the rider sees it and the normal price', async ({ page, browser }) => {
    await militaryEntry(page, 'Barasa', 2);

    const { panel, close } = await adminPage(browser);
    await panel.getByRole('button', { name: 'Reject Barasa Soldier' }).first().click({ timeout: 20_000 });
    await panel.getByLabel('Reason for Barasa Soldier').fill('Service number not found');
    await panel.getByRole('button', { name: 'Not accepted' }).click();
    await expect(panel.getByText('Barasa Soldier: military entry not accepted.')).toBeVisible();
    await close();

    await page.reload();
    await expect(page.getByText(/could not approve the military entry.*Service number not found/)).toBeVisible();
    await expect(page.getByText('KES 0')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Continue to payment' })).toBeEnabled();
});

test('a military entry opened at /register can be turned into a civilian one', async ({ page }) => {
    await militaryEntry(page, 'Wekesa', 4);
    await page.goto('/register/review');
    const military = page.getByRole('region', { name: 'Military entry' });
    await military.getByRole('button', { name: 'Register as a civilian instead' }).click();
    await expect(military).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Waiting for approval' })).toHaveCount(0);
    await expect(page.getByText('KES 0')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Continue to payment' })).toBeEnabled();
    // The rider's rank and service are gone too: going back to /military/register is a new claim.
    await page.reload();
    await expect(page.getByRole('region', { name: 'Military entry' })).toHaveCount(0);
});

test('a military entry with no riders yet has nothing for an admin to decide', async ({ page, browser }) => {
    const email = `military-5-${run}@test.local`;
    await signUp(page, email, email, { firstName: 'Lagat', lastName: 'Soldier' }, '/military/register');
    await chooseCircuit(page, 'RECON CIRCUIT', 'Individual Entry');
    await expect(page.getByRole('button', { name: '+ Add the rider' })).toBeVisible();

    const { panel, close } = await adminPage(browser);
    await expect(panel.getByText('No riders yet').first()).toBeVisible({ timeout: 20_000 });
    await expect(panel.getByRole('button', { name: 'Approve this entry' })).toHaveCount(0);
    await close();
});
