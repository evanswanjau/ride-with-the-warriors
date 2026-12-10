/** Steps of the 2027 registration flow shared by the registration and military browser tests. */
import type { Locator, Page } from '@playwright/test';
import { expect } from './fixtures';
import { dtbNext } from './helpers';

export type Rider = { firstName: string; lastName: string; idNumber: string; dob: string; gender: 'male' | 'female'; email?: string; phone: string };

/** Fills the full rider form inside `scope` (first and last name only when given). */
export async function fillRider(scope: Locator, r: Rider, opts: { names?: boolean; military?: boolean } = {}) {
    if (opts.military) {
        await scope.getByRole('combobox', { name: 'Service', exact: true }).selectOption('KA');
        await scope.getByRole('combobox', { name: 'Rank' }).selectOption('Cpl');
    }
    if (opts.names !== false) {
        await scope.getByLabel('First name').fill(r.firstName);
        await scope.getByLabel('Last name').fill(r.lastName);
    }
    await scope.getByLabel(opts.military ? 'Service number' : 'National ID or passport number').fill(r.idNumber);
    await scope.getByLabel('Date of birth').fill(r.dob);
    await scope.getByLabel('Gender').selectOption(r.gender);
    if (r.email) await scope.getByLabel('Email').fill(r.email);
    await scope.getByLabel('Phone number').fill(r.phone);
    await scope.getByLabel('Full cycling kit size').selectOption('M');
    await scope.getByLabel('Emergency contact name').fill('Next of Kin');
    await scope.getByLabel('Emergency contact phone').fill('0711000001');
}

export async function chooseCircuit(page: Page, circuit: string, type?: string) {
    await page.getByRole('radio', { name: circuit }).click();
    await page.getByRole('button', { name: 'Continue to Registration' }).click();
    if (type) {
        await page.getByRole('radio', { name: type }).click();
        await page.getByRole('button', { name: 'Continue', exact: true }).click();
    }
}

/** Review → payment page → mock DTB pays → confirmation. */
export async function reviewAndPay(page: Page) {
    await page.getByRole('button', { name: 'Review', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Review Registration' })).toBeVisible();
    await page.getByRole('button', { name: 'Continue to payment' }).click();
    await expect(page.getByLabel('M-Pesa phone number')).toHaveValue(/^254\d{9}$/);
    await dtbNext('success');
    await page.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
    await expect(page.getByRole('heading', { name: /You're In!/ })).toBeVisible({ timeout: 30_000 });
    // The confirmation names this year's event, not last year's.
    await expect(page.locator('.sx-subtitle')).toContainText('Ride With The Warriors 2027');
}
