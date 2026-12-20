/** Public pages load without errors (desktop and mobile). */
import { test, expect } from './fixtures';

for (const path of ['/', '/about', '/circuits', '/faqs', '/gallery', '/results', '/2026', '/donate', '/login', '/contact']) {
    test(`page ${path} loads`, async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', e => errors.push(e.message));
        const res = await page.goto(path);
        expect(res?.ok()).toBe(true);
        await expect(page.locator('body')).not.toBeEmpty();
        expect(errors).toEqual([]);
    });
}

test("the circuits page takes its fees from the event and links to today's registration", async ({ page }) => {
    await page.goto('/circuits');
    // Fees come from the event's price list (GET /registrations/config/categories), not a fixed list.
    await expect(page.getByText(/^KES [\d,]+(–[\d,]+)? \(Individual\) \/ KES [\d,]+ \(Team\)$/).first()).toBeVisible();
    for (const link of await page.getByRole('link', { name: /^Register for / }).all()) {
        await expect(link).toHaveAttribute('href', /\/register$/);
    }
    for (const path of ['/privacy-policy', '/terms-and-conditions']) {
        await page.goto(path);
        await expect(page.getByRole('link', { name: 'Register Now' }).first()).toBeVisible();
        for (const link of await page.getByRole('link', { name: 'Register Now' }).all()) {
            await expect(link).not.toHaveAttribute('href', /\/register\/step\//);
        }
    }
});
