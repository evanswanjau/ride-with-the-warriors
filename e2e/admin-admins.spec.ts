/**
 * Admins page: a super admin invites a new admin by email; the invitee sets a password from
 * the link (read from Mailpit) and is signed in with their areas; disabling signs them out.
 */
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { waitForMessage } from './helpers';

async function logIn(page: Page, email: string, password: string) {
    await page.goto('/admin?year=2026');
    await page.getByPlaceholder('Enter email address').fill(email);
    await page.getByPlaceholder('••••••••').fill(password);
    await page.locator('button[type="submit"]').click();
}

const nav = (page: Page) => page.locator('.ad-sidebar');

test('a super admin invites an admin, who sets a password; disabling signs them out', async ({ page, browser }) => {
    const email = `new.admin.${Date.now()}@test.local`;
    await logIn(page, 'admin@ridewithwarriors.com', 'Password@123');
    await nav(page).getByRole('link', { name: 'Admins', exact: true }).click();
    await expect(page.locator('.ad-page-title')).toHaveText('Admins');

    const since = new Date(Date.now() - 1000);
    await page.getByRole('button', { name: 'Invite an admin' }).click();
    await page.getByLabel('Name', { exact: true }).fill('Wanjiku Admin');
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByRole('button', { name: 'Send invite' }).click();
    await expect(page.getByText('Tick at least one.')).toBeVisible();
    await page.getByRole('button', { name: 'Kit desk' }).click();
    await expect(page.getByRole('checkbox', { name: /^Kit check-in/ })).toBeChecked();
    await page.getByRole('button', { name: 'Send invite' }).click();
    await expect(page.getByText(`Invite sent to ${email}.`, { exact: false })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Waiting invites' })).toContainText(email);

    // The invitee opens the link from their email, in their own browser.
    const { text } = await waitForMessage(email, since);
    const link = text.match(/https?:\/\/\S+\/admin\/invite\/[A-Za-z0-9_-]+/)?.[0];
    expect(link, 'invite link in the email').toBeTruthy();
    const invitee = await (await browser.newContext()).newPage();
    await invitee.addInitScript(() => { try { localStorage.setItem('rwtw-feedback-prompt-dismissed', '1'); } catch { /* ignore */ } });
    await invitee.goto(new URL(link!).pathname);
    await expect(invitee.getByText('You get Kit check-in.')).toBeVisible();
    await invitee.getByLabel('New password').fill('short');
    await invitee.getByLabel('Type it again').fill('short');
    await invitee.getByRole('button', { name: /Set password and sign in/ }).click();
    await expect(invitee.getByText('Use at least 10 characters.')).toBeVisible();
    await invitee.getByLabel('New password').fill('a-Good-password-27');
    await invitee.getByLabel('Type it again').fill('a-Good-password-27');
    await invitee.getByRole('button', { name: /Set password and sign in/ }).click();
    await expect(invitee.locator('.ad-side-foot').getByText('Wanjiku Admin')).toBeVisible();
    // The kit desk starts on Check-in, has only that page, and an old link to another one says so.
    await expect(invitee.locator('.ad-page-title')).toHaveText('Check-in');
    await expect(nav(invitee).getByRole('link')).toHaveText(['Check-in']);
    await invitee.goto('/admin/payments?year=2026');
    await expect(invitee.getByText('You do not have access to this page. Ask the super admin.')).toBeVisible();

    // The super admin adds Bikes: it is there on the next page, without signing in again.
    await page.reload();
    await page.getByRole('button', { name: 'Change what Wanjiku Admin can use' }).click();
    await page.getByRole('button', { name: 'Bike desk' }).click();
    await page.getByRole('button', { name: 'Save access' }).click();
    await expect(page.getByText('Access of Wanjiku Admin saved.')).toBeVisible();
    await expect(page.locator('.ad-tr').filter({ hasText: email })).toContainText('Kit check-in, Bikes');
    await nav(invitee).getByRole('link', { name: 'Check-in' }).click();
    await expect(nav(invitee).getByRole('link')).toHaveText(['Check-in', 'Bike Hires']);

    // The link works once only.
    await invitee.goto(new URL(link!).pathname);
    await expect(invitee.getByText(/expired or was already used/)).toBeVisible();

    // The super admin disables the new admin: their next request signs them out.
    await page.reload();
    const row = page.locator('.ad-tr').filter({ hasText: email });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: 'Disable Wanjiku Admin' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Disable' }).click();
    await expect(page.getByText('Wanjiku Admin disabled.')).toBeVisible();
    await expect(row).toContainText('Disabled');

    await invitee.goto('/admin/registrations?year=2026');
    await expect(invitee.getByPlaceholder('Enter email address')).toBeVisible();
    await logIn(invitee, email, 'a-Good-password-27');
    await expect(invitee.getByText(/This admin account is disabled/)).toBeVisible();
    await invitee.context().close();
});

test('an admin who forgot the password sets a new one from the email', async ({ page }) => {
    const email = 'admin@ridewithwarriors.com';
    await page.goto('/admin');
    await page.getByRole('button', { name: 'Forgot your password?' }).click();
    const since = new Date(Date.now() - 1000);
    await page.getByLabel('Email').fill(email);
    await page.getByRole('button', { name: 'Send me a link' }).click();
    await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();

    const { text } = await waitForMessage(email, since);
    const link = text.match(/https?:\/\/\S+\/admin\/invite\/[A-Za-z0-9_-]+/)?.[0];
    expect(link, 'password link in the email').toBeTruthy();
    await page.goto(new URL(link!).pathname);
    await expect(page.getByRole('heading', { name: 'Set a new password' })).toBeVisible();
    // The seed's own password again, for the other tests.
    await page.getByLabel('New password').fill('Password@123');
    await page.getByLabel('Type it again').fill('Password@123');
    await page.getByRole('button', { name: 'Set password and sign in' }).click();
    await expect(page.locator('.ad-page-title')).toHaveText('Overview', { timeout: 20_000 });
});
