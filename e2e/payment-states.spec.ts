/**
 * The payment page when the server says no: a prompt already out (PAYMENT_IN_PROGRESS) waits
 * instead of sending a second one, and the entry can't be changed meanwhile; an entry paid in
 * another tab (ALREADY_PAID) goes to its confirmation, not an error, but a cancelled one does
 * not; places held by other riders' prompts (PLACES_HELD) mean "try again later", not the
 * waitlist; and leaving the page stops its checks.
 */
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { cancelEntry, dtbNext, ensure2027Event, paidRiders2027, setRiderCap, signUp } from './helpers';
import { chooseCircuit, fillRider } from './registerFlow';

const run = Date.now().toString().slice(-7);

/** A phone rider's individual Recon entry, up to the payment page. Returns its address. */
async function toPayment(page: Page, firstName: string, n: number) {
    const email = `paystate-${n}-${run}@test.local`;
    await signUp(page, email, email, { firstName, lastName: 'Payer' }, '/register');
    await chooseCircuit(page, 'RECON CIRCUIT', 'Individual Entry');
    const form = page.getByRole('region', { name: 'Your details' });
    await fillRider(form, { firstName, lastName: 'Payer', idNumber: `${run}${n}`, dob: '1992-02-02', gender: 'female', email, phone: `0719${run.slice(-5)}${n}` });
    await form.getByRole('button', { name: 'Add rider' }).click();
    await page.getByRole('button', { name: 'Review', exact: true }).click();
    await page.getByRole('button', { name: 'Continue to payment' }).click();
    await expect(page.getByLabel('M-Pesa phone number')).toHaveValue(/^254\d{9}$/);
    return new URL(page.url()).pathname;
}

test.beforeAll(async ({ request }) => {
    await ensure2027Event(request);
});

// First, because the unanswered prompt of the next test holds a place for half an hour.
test('when the places left are held by other prompts the rider is told to try again, not sent to the waitlist', async ({ page, browser, request }) => {
    const other = await browser.newContext();
    const first = await other.newPage();
    try {
        await setRiderCap(request, await paidRiders2027(request) + 1);
        await toPayment(first, 'Kerubo', 5);
        await dtbNext('timeout');
        await first.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
        await expect(first.getByText('Prompt Sent!')).toBeVisible();

        await toPayment(page, 'Akinyi', 6);
        await page.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
        await expect(page.getByText(/All the places left are being paid for right now/)).toBeVisible();
        await expect(page.getByRole('button', { name: /Try again in \d+:\d\d/ })).toBeDisabled();
        await expect(page.getByRole('button', { name: 'Join the waitlist' })).toHaveCount(0);
    } finally {
        await setRiderCap(request, null);
        await other.close();
    }
});

test('a prompt already on the phone is waited for, not sent twice, and the entry stays as it is', async ({ page }) => {
    await toPayment(page, 'Wanjiku', 1);
    await dtbNext('timeout');
    await page.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
    await expect(page.getByText('Prompt Sent!')).toBeVisible();

    // "Send again" while the first prompt is still out: the server refuses a second one.
    await page.getByRole('button', { name: "Didn't receive the prompt? Send again" }).click();
    await page.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
    await expect(page.getByText('A payment prompt is already on your phone')).toBeVisible();
    await expect(page.getByRole('button', { name: /Send a new prompt in \d+s/ })).toBeDisabled();

    // Changing the entry waits for the prompt too.
    await page.goto('/register/riders');
    await page.getByRole('button', { name: 'Edit Wanjiku Payer' }).click();
    await page.getByRole('button', { name: 'Save details' }).click();
    await expect(page.getByText(/A payment prompt is already on your phone for this entry/)).toBeVisible();
});

test('paying an entry already paid in another tab shows its confirmation', async ({ page, context }) => {
    const path = await toPayment(page, 'Achieng', 2);
    const other = await context.newPage();
    await other.goto(path);
    await expect(other.getByLabel('M-Pesa phone number')).toHaveValue(/^254\d{9}$/);

    await dtbNext('success');
    await page.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
    await expect(page.getByRole('heading', { name: /You're In!/ })).toBeVisible({ timeout: 30_000 });

    await other.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
    await expect(other.getByRole('heading', { name: /You're In!/ })).toBeVisible({ timeout: 30_000 });
});

test('an entry cancelled meanwhile is shown as cancelled, not as paid', async ({ page, request }) => {
    const path = await toPayment(page, 'Nafula', 3);
    const riderId = path.split('/').pop()!;
    await cancelEntry(request, riderId);
    await page.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
    await expect(page.getByText('This entry was cancelled, so it cannot be paid.')).toBeVisible();
    await expect(page.getByRole('heading', { name: /You're In!/ })).toHaveCount(0);
    await page.goto(`/success/${riderId}`);
    await expect(page.getByText('This entry was cancelled.')).toBeVisible();
    await expect(page.getByRole('heading', { name: /You're In!/ })).toHaveCount(0);
});

test('leaving the payment page stops its checks: a late payment does not pull the rider back', async ({ page }) => {
    const path = await toPayment(page, 'Moraa', 4);
    const riderId = path.split('/').pop()!;
    // The payment check is slow to answer, so one is still on its way when the rider leaves.
    await page.route(`**/registrations/${riderId}`, async route => {
        await new Promise(r => setTimeout(r, 4000));
        await route.continue();
    });
    await dtbNext('success');
    const checking = page.waitForRequest(req => req.url().endsWith(`/registrations/${riderId}`) && req.method() === 'GET');
    await page.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
    await checking;
    await page.getByRole('link', { name: 'My account' }).click();
    await expect(page).toHaveURL(/\/account$/);
    await page.waitForTimeout(8000);
    await expect(page).toHaveURL(/\/account$/);
});
