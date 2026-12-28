/**
 * "I paid, but got no confirmation": M-Pesa never answers, so the rider sends the code. An admin
 * turns the first report down with a reason, the rider sends another, and approving that one pays
 * the entry. Nothing asks the rider to pay again while a report is open.
 */
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { dtbNext, ensure2027Event, signUp } from './helpers';
import { chooseCircuit, fillRider } from './registerFlow';

const run = Date.now().toString().slice(-7);
const LINK = 'I paid, but got no confirmation';
const SENT = /Do not pay again\. We will confirm once we have checked\./;

test.beforeAll(async ({ request }) => {
    await ensure2027Event(request);
});

async function sendReport(page: Page, code: string) {
    await page.getByRole('button', { name: LINK }).click();
    await page.getByLabel('M-Pesa code').fill(code);
    await page.getByLabel('Amount paid, KES').fill('2,000');
    await page.getByRole('button', { name: 'Send details' }).click();
    await expect(page.getByText(SENT)).toBeVisible();
}

test('a donor without an account reports a payment', async ({ page }) => {
    await page.clock.install();
    await page.goto('/donate?amount=500');
    await page.getByLabel('Full name').fill('Dan Donor');
    await page.getByLabel('Email address').fill(`donor-${run}@test.local`);
    await page.getByLabel('M-Pesa phone number').fill('0712345678');
    await dtbNext('timeout');
    await page.getByRole('button', { name: 'Donate KES 500' }).click();
    await expect(page.getByText('Prompt Sent!')).toBeVisible();
    await expect(async () => {
        await page.clock.fastForward(3000);
        await expect(page.getByText('Still waiting')).toBeVisible({ timeout: 100 });
    }).toPass({ timeout: 60_000, intervals: [50] });
    await sendReport(page, `TLD${run}`);
    await expect(page.getByRole('button', { name: /Donate|Send the prompt/ })).toHaveCount(0);
});

test('a rider reports a payment, is told why it was rejected, and is paid when the next is approved', async ({ page, browser }) => {
    test.setTimeout(300_000);
    const email = `payreport-${run}@test.local`;
    await page.clock.install();
    await signUp(page, email, email, { firstName: 'Njeri', lastName: 'Payer' }, '/register');
    await chooseCircuit(page, 'RECON CIRCUIT', 'Individual Entry');
    const form = page.getByRole('region', { name: 'Your details' });
    await fillRider(form, { firstName: 'Njeri', lastName: 'Payer', idNumber: `${run}8`, dob: '1992-02-02', gender: 'female', email, phone: `0719${run.slice(-5)}8` });
    await form.getByRole('button', { name: 'Add rider' }).click();
    await page.getByRole('button', { name: 'Review', exact: true }).click();
    await page.getByRole('button', { name: 'Continue to payment' }).click();
    await expect(page.getByLabel('M-Pesa phone number')).toHaveValue(/^254\d{9}$/);
    const payment = page.url();

    // The account offers it too, beside paying.
    await page.goto('/account');
    await page.getByRole('link', { name: 'Details' }).click();
    await page.getByRole('button', { name: LINK }).click();
    await expect(page.getByRole('dialog').getByLabel('M-Pesa code')).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();
    await page.goto(payment);

    await dtbNext('timeout');
    await page.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
    await expect(page.getByText('Prompt Sent!')).toBeVisible();
    await expect(page.getByRole('button', { name: LINK })).toHaveCount(0);

    // A minute and a half without an answer.
    await expect(async () => {
        await page.clock.fastForward(3000);
        await expect(page.getByText('Still waiting')).toBeVisible({ timeout: 100 });
    }).toPass({ timeout: 60_000, intervals: [50] });

    await page.getByRole('button', { name: LINK }).click();
    await expect(page.getByLabel('Phone that paid')).toHaveValue(/^254\d{9}$/);
    await page.getByRole('button', { name: 'Send details' }).click();
    await expect(page.getByText('Enter the M-Pesa code, like TLS4ABC123.')).toBeVisible();
    await expect(page.getByLabel('M-Pesa code')).toBeFocused();
    await page.getByRole('button', { name: 'Go back' }).click();
    await sendReport(page, 'tlz4 wrong1');

    // The account and the payment page say the same, and offer no payment.
    await page.goto('/account');
    await expect(page.getByRole('link', { name: 'View entry' })).toBeVisible();
    await page.getByRole('link', { name: 'View entry' }).click();
    await expect(page.getByText(SENT)).toBeVisible();
    await expect(page.getByRole('link', { name: /^Pay/ })).toHaveCount(0);
    await page.goto(payment);
    await expect(page.getByText(SENT)).toBeVisible();
    await expect(page.getByLabel('M-Pesa phone number')).toHaveCount(0);

    // The admin finds it from the Overview and turns it down.
    const office = await browser.newContext({ viewport: { width: 1366, height: 860 } });
    const admin = await office.newPage();
    await admin.goto('/admin/login');
    await admin.getByPlaceholder('Enter email address').fill('admin@ridewithwarriors.com');
    await admin.getByPlaceholder('••••••••').fill('Password@123');
    await admin.locator('button[type="submit"]').click();
    await admin.getByRole('link', { name: /Riders who say they paid/ }).click();
    const row = admin.getByRole('listitem').filter({ hasText: 'TLZ4WRONG1' });
    await expect(row).toContainText('Njeri Payer');
    await expect(row).toContainText('KES 2,000');
    await row.getByRole('button', { name: /^Reject/ }).click();
    await admin.getByLabel('Reason, sent to the rider').fill('That code is not on our statement. Please check it.');
    await admin.getByRole('button', { name: 'Reject and send' }).click();
    await expect(admin.getByText('Report rejected. The rider is told why.')).toBeVisible();
    await expect(row).toHaveCount(0);

    // The open page hears of it, and takes another report.
    await expect(async () => {
        await page.clock.fastForward(3000);
        await expect(page.getByText('That code is not on our statement. Please check it.')).toBeVisible({ timeout: 100 });
    }).toPass({ timeout: 30_000, intervals: [100] });
    await expect(page.getByRole('button', { name: 'Send M-Pesa Prompt' })).toBeVisible();
    await sendReport(page, `TLZ${run}`);

    await admin.reload();
    await row.or(admin.getByRole('listitem').filter({ hasText: `TLZ${run}` })).getByRole('button', { name: /^Approve/ }).click();
    await expect(admin.getByText(/Check the code on the M-Pesa or DTB statement first/)).toBeVisible();
    // The statement has the full price, which the rider typed wrong.
    const due = (await admin.locator('.ui-facts').getByText(/^KES/).first().innerText()).replace('KES ', '');
    await admin.getByLabel('Amount received, KES').fill(due);
    // For two real minutes the prompt may still be answered, and the server says to wait.
    await expect(async () => {
        const approve = admin.getByRole('button', { name: 'Approve payment' });
        if (await approve.isVisible()) await approve.click();
        await expect(admin.getByText(`Payment of KES ${due} recorded.`)).toBeVisible({ timeout: 4000 });
    }).toPass({ timeout: 130_000 });

    await expect(async () => {
        await page.clock.fastForward(3000);
        await expect(page.getByRole('heading', { name: /You're In!/ })).toBeVisible({ timeout: 100 });
    }).toPass({ timeout: 30_000, intervals: [100] });
    await office.close();
});
