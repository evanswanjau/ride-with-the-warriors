/** 2027 teaser: menu, countdown and forms, with the 2027 event set up as in January (nothing open yet). */
import { test, expect } from './fixtures';
import { ensureTeaser2027Event } from './helpers';

// Year, dates and place on these pages come from the current event.
test.beforeAll(async ({ request }) => { await ensureTeaser2027Event(request); });

/** The 2027 menu (nav27.ts): no year, and results and winners are not in it. */
const MENU = [
    { name: 'Circuits', path: '/circuits' },
    { name: 'About', path: '/about' },
    { name: 'Gallery', path: '/gallery' },
    { name: 'FAQs', path: '/faqs' },
    { name: 'Contact', path: '/contact' },
    { name: 'Donate', path: '/donate' },
    { name: 'Raffle', path: '/raffle/step/1' },
];

test('home shows 2027 facts and countdown, and links to nothing from 2026', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('9 May 2027').first()).toBeVisible();
    await expect(page.getByText(/Ulinzi/).first()).toBeVisible();
    await expect(page.getByTestId('countdown')).toBeVisible();
    await expect(page.getByTestId('countdown-cell')).toHaveCount(4);
    await expect(page.getByRole('link', { name: /2026/ })).toHaveCount(0);
});

test('desktop: the menu links to every page, with no results, winners or 2026 in it', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop menu');
    await page.goto('/');
    const menu = page.locator('header[data-site-header]').getByRole('navigation', { name: 'Main' });
    for (const item of MENU) await expect(menu.getByRole('link', { name: item.name, exact: true })).toHaveAttribute('href', item.path);
    await expect(menu.getByRole('link', { name: /2026|Results|Winners/i })).toHaveCount(0);
    await menu.getByRole('link', { name: 'Gallery', exact: true }).click();
    await expect(page).toHaveURL(url => url.pathname === '/gallery');
});

test('mobile: the menu links to every page, with no results, winners or 2026 in it', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile menu');
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    const menu = page.getByRole('dialog', { name: 'Menu' });
    for (const item of MENU) await expect(menu.getByRole('link', { name: item.name, exact: true })).toHaveAttribute('href', item.path);
    await expect(menu.getByRole('link', { name: /2026|Results|Winners/i })).toHaveCount(0);
    await menu.getByRole('link', { name: 'Gallery', exact: true }).click();
    await expect(page).toHaveURL(url => url.pathname === '/gallery');
    await expect(menu).toBeHidden();
});

test('/2026, the old highlights address, opens the gallery with the 2026 photos', async ({ page }) => {
    await page.goto('/2026');
    await expect(page).toHaveURL(url => url.pathname === '/gallery');
    await expect(page.getByTestId('year-2026')).toBeVisible();
});

test('pre-register form submits to the API', async ({ page }) => {
    await page.goto('/register/notify');
    await expect(page.getByRole('heading', { name: /Pre-register for RWTW 27/i })).toBeVisible();
    await page.getByPlaceholder('e.g. James', { exact: true }).fill('Teaser');
    await page.getByPlaceholder('e.g. james@example.com').fill(`teaser-${Date.now()}@example.com`);
    await page.getByRole('button', { name: /Notify Me for 2027/ }).click();
    await expect(page.getByText("You're on the list!")).toBeVisible();
});

test('feedback form submits to the API', async ({ page }) => {
    await page.goto('/feedback');
    await page.getByRole('radio', { name: /Cyclist/ }).check();
    await page.getByRole('button', { name: /5 stars/ }).click();
    await page.getByRole('button', { name: 'Submit Feedback' }).click();
    await expect(page.getByText(/Your feedback has been received/)).toBeVisible();
});
