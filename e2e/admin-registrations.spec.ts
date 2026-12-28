/**
 * One rider's page: correct a rider's details, record a refund note, cancel the entry.
 * Uses Moses Ruto (seed-demo.ts, a complimentary military entry no other spec touches).
 */
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

async function openMoses(page: Page) {
    await page.goto('/admin/registrations?year=2026');
    await page.getByPlaceholder('Enter email address').fill('admin@ridewithwarriors.com');
    await page.getByPlaceholder('••••••••').fill('Password@123');
    await page.locator('button[type="submit"]').click();
    await page.getByPlaceholder(/^Search/).fill('Moses');
    await expect(page).toHaveURL(/search=Moses/); // the list follows once typing stops
    await page.getByRole('link', { name: 'Moses Ruto' }).first().click();
    await expect(page.getByRole('heading', { name: 'Moses Ruto' })).toBeVisible({ timeout: 20_000 });
}

test('an admin corrects a rider, notes a refund and cancels the entry, with reasons on record', async ({ page }) => {
    await openMoses(page);
    const box = page.getByRole('dialog');

    await page.getByRole('button', { name: 'Edit rider' }).click();
    await box.getByText('XL', { exact: true }).click();
    await box.getByLabel('Reason for the change').fill('Asked for a bigger size');
    await box.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Moses Ruto saved.')).toBeVisible();
    await expect(page.getByText(/^Kit size changed .*to XL$/)).toBeVisible();

    await page.getByRole('button', { name: 'Refund note' }).click();
    await box.getByLabel('Amount given back in KES (optional)').fill('500');
    await box.getByLabel('Note').fill('Refunded the kit difference by M-Pesa');
    await box.getByRole('button', { name: /^Save/ }).click();
    await expect(page.getByText('Refunded the kit difference by M-Pesa')).toBeVisible();

    await page.getByRole('button', { name: 'Cancel entry' }).click();
    await box.getByLabel('Reason').fill('Rider withdrew');
    await box.getByRole('button', { name: /^Cancel/ }).click();
    await expect(box).toHaveCount(0);
    await expect(page.locator('.rd-actions')).toBeVisible();
    // A cancelled entry cannot be cancelled again.
    await expect(page.getByRole('button', { name: 'Cancel entry' })).toHaveCount(0);
});
