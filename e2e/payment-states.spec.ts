/**
 * The payment page when the server says no: a prompt already out (PAYMENT_IN_PROGRESS) waits
 * instead of sending a second one, and the entry can't be changed meanwhile; an entry paid in
 * another tab (ALREADY_PAID) goes to its confirmation, not an error.
 */
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { dtbNext, ensure2027Event, signUp } from './helpers';
import { chooseCircuit, fillRider } from './registerFlow';

const run = Date.now().toString().slice(-7);

/** A phone rider's individual Recon entry, up to the payment page. Returns its address. */
async function toPayment(page: Page, firstName: string, n: number) {
    const email = `paystate-${n}-${run}@test.local`;
    await signUp(page, email, email, { firstName, lastName: 'Payer' }, '/register');
    await chooseCircuit(page, 'RECON CIRCUIT', 'Individual Entry');
    await page.getByRole('button', { name: '+ Add the rider' }).click();
    const form = page.getByRole('region', { name: 'Add the rider' });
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
