/** Away from the live address the site never asks for Google. The live address: e2e-perf/analytics.spec.ts. */
import { test, expect } from './fixtures';
import { isAnalytics } from './noAnalytics';

for (const path of ['/', '/admin']) {
    test(`${path} on the local site never asks for Google Analytics`, async ({ page }) => {
        const asked: string[] = [];
        page.on('request', r => { if (isAnalytics(r.url())) asked.push(r.url()); });
        await page.goto(path);
        await page.keyboard.press('Tab');
        await page.waitForTimeout(5500); // on the live site the script comes by itself 5 s after load
        expect(asked).toEqual([]);
    });
}
