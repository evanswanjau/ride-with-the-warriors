/**
 * The Route kit page (/__kit, development builds only) passes the checks every page must pass.
 * Needs only the built site: npm run e2e:perf
 */
import { expect } from '@playwright/test';
import { test } from '../e2e/noAnalytics';
import { contrastRatio } from '../src/kit/contrast';
import { expectContrast, expectMinTextSize, expectMotionOff, expectNoSideScroll, expectTapTargets } from '../e2e/checks27';

const PIXEL = Buffer.from('R0lGODlhAQABAAAAACw=', 'base64');

test.beforeEach(async ({ page }) => {
    await page.route('https://res.cloudinary.com/**', (r) => r.fulfill({ status: 200, contentType: 'image/gif', body: PIXEL }));
    await page.route('**/missing.jpg', (r) => r.abort());
    await page.goto('/__kit', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'The Route kit' })).toBeVisible();
});

test('kit fonts load from this site, not Google', async ({ page }) => {
    const external: string[] = [];
    page.on('request', (r) => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) external.push(r.url()); });
    await page.reload({ waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const loaded = await page.evaluate(() => [
        document.fonts.check('900 56px Unbounded'),
        document.fonts.check('400 19px "Bricolage Grotesque"'),
        document.fonts.check('600 14px "IBM Plex Mono"'),
    ]);
    expect(loaded).toEqual([true, true, true]);
    expect(external).toEqual([]);
});

test('kit has no sideways scroll at 360px', async ({ page }) => {
    await expectNoSideScroll(page);
});

test('every kit control is at least 44px tall on a phone', async ({ page }) => {
    await expectTapTargets(page, 'main');
});

test('kit motion stops under reduce-motion', async ({ page }) => {
    await expectMotionOff(page);
});

test('kit text passes contrast', async ({ page }) => {
    await expectContrast(page);
});

test('a photo that fails to load keeps its frame', async ({ page }) => {
    const box = await page.getByTestId('missing-photo').boundingBox();
    expect(box).not.toBeNull();
    expect(Math.abs(box!.height - box!.width * 5 / 4)).toBeLessThanOrEqual(1);
});

test('the hero route dot moves, and the route draws', async ({ page }) => {
    await expect(page.locator('animateMotion')).toHaveCount(1);
    await expect(page.locator('.k-route-draw').first()).toBeVisible();
});

test('no kit text renders below 13px on a 360px phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.reload({ waitUntil: 'networkidle' });
    await expectMinTextSize(page);
});

test('a waiting tag on a dark section is readable', async ({ page }) => {
    const [fg, bg] = await page.locator('.k-dark .k-tag--wait').first().evaluate((el) => {
        const hex = (rgb: string) => '#' + (rgb.match(/\d+/g) ?? []).slice(0, 3).map((v) => Number(v).toString(16).padStart(2, '0')).join('');
        return [hex(getComputedStyle(el).color), hex(getComputedStyle(el.closest('.k-dark')!).backgroundColor)];
    });
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
});
