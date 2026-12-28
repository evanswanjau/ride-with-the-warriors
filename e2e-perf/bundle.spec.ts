import { expect, type Page } from '@playwright/test';
import { isAnalytics, test } from '../e2e/noAnalytics';

const HEAVY = /AdminPage|recharts|xlsx|jspdf|html2canvas|html-to-image/i;
const PIXEL = Buffer.from('R0lGODlhAQABAAAAACw=', 'base64');

/** Loads a path and returns every script/image URL requested. Cloudinary is stubbed so the test runs offline. */
async function collect(page: Page, path: string) {
    const urls: string[] = [];
    await page.route('https://res.cloudinary.com/**', (r) => r.fulfill({ status: 200, contentType: 'image/gif', body: PIXEL }));
    page.on('request', (r) => urls.push(r.url()));
    await page.goto(path, { waitUntil: 'networkidle' });
    return urls;
}

test('homepage loads no admin, chart, spreadsheet or PDF code', async ({ page }) => {
    const urls = await collect(page, '/');
    const scripts = urls.filter((u) => /\.js(\?|$)/.test(u) && u.startsWith('http://localhost'));
    expect(scripts.length).toBeGreaterThan(0);
    expect(scripts.filter((u) => HEAVY.test(u))).toEqual([]);
});

test('homepage serves photos from Cloudinary, sized, with no bundled JPEGs', async ({ page }) => {
    const urls = await collect(page, '/');
    expect(urls.filter((u) => /\.jpe?g(\?|$)/i.test(u) && u.startsWith('http://localhost'))).toEqual([]);
    const cld = urls.filter((u) => u.startsWith('https://res.cloudinary.com/'));
    expect(cld.length).toBeGreaterThan(0);
    for (const u of cld) expect(u).toMatch(/f_auto,q_auto,c_limit,w_\d+/);
    const imgs = await page.locator('img[data-year]').evaluateAll((els) =>
        els.map((e) => ({ w: e.getAttribute('width'), h: e.getAttribute('height') })));
    expect(imgs.length).toBeGreaterThan(0);
    for (const i of imgs) { expect(Number(i.w)).toBeGreaterThan(0); expect(Number(i.h)).toBeGreaterThan(0); }
});

test('admin code is fetched only when /admin is opened', async ({ page }) => {
    const urls = await collect(page, '/admin');
    expect(urls.some((u) => /AdminPage/.test(u))).toBe(true);
});

test('gallery lists 2025 albums from Cloudinary', async ({ page }) => {
    const urls = await collect(page, '/gallery');
    expect(urls.filter((u) => /\.jpe?g(\?|$)/i.test(u) && u.startsWith('http://localhost'))).toEqual([]);
    await expect(page.getByTestId('year-2025')).toBeVisible();
});

test('homepage logos are small, resized images', async ({ page }) => {
    const sizes: { url: string; bytes: number }[] = [];
    page.on('response', async (r) => {
        const url = r.url();
        if (url.startsWith('http://localhost') && r.request().resourceType() === 'image') {
            const body = await r.body().catch(() => Buffer.alloc(0));
            sizes.push({ url, bytes: body.length });
        }
    });
    await collect(page, '/');
    await page.locator('.h27-logos').evaluate((el) => el.scrollIntoView());
    await expect.poll(() => sizes.some((s) => /kdf/i.test(s.url))).toBe(true);
    await page.waitForLoadState('networkidle');
    for (const s of sizes) expect(s.bytes, s.url).toBeLessThan(40 * 1024);
    expect(sizes.filter((s) => /kdf/i.test(s.url)).every((s) => /\.webp$/.test(s.url))).toBe(true);
});

test('fonts are self-hosted and preloaded; no analytics away from the live site', async ({ page }) => {
    const urls = await collect(page, '/');
    expect(urls.filter((u) => /fonts\.(googleapis|gstatic)\.com/.test(u))).toEqual([]);
    expect(urls.some((u) => /\/assets\/bebasneue-normal-400-[\w-]+\.woff2$/.test(u))).toBe(true);
    expect(await page.locator('link[rel="preload"][as="font"]').count()).toBeGreaterThan(0);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(500);
    expect(urls.filter(isAnalytics)).toEqual([]);
});

test('gallery covers and thumbnails are responsive Cloudinary images', async ({ page }) => {
    await collect(page, '/gallery');
    const cover = page.locator('.gallery-album img').first();
    const covers = (await cover.getAttribute('srcset')) ?? '';
    for (const w of [400, 800]) expect(covers).toContain(`w_${w}/`);
    expect(await cover.getAttribute('sizes')).toContain('50vw');
    await page.locator('.gallery-album').first().click();
    const thumb = page.getByTestId('gallery-thumb').first();
    await expect(thumb).toBeVisible();
    const srcset = (await thumb.getAttribute('srcset')) ?? '';
    for (const w of [240, 400, 600]) expect(srcset).toContain(`w_${w}/`);
    expect(await thumb.getAttribute('sizes')).toContain('33vw');
});
