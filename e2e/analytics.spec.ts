/** The page still asks for Google Analytics, as for a real visitor, and in a test run it never gets there. */
import { test, expect } from './fixtures';
import { isAnalytics } from './noAnalytics';

for (const path of ['/', '/admin']) {
    test(`${path} asks for Google Analytics and the test browser cannot reach it`, async ({ browser }) => {
        const page = await (await browser.newContext()).newPage();
        const asked = page.waitForRequest(r => isAnalytics(r.url()));
        await page.goto(path);
        await page.keyboard.press('Tab'); // the tag loads on the first key, tap or scroll
        const request = await asked;
        await expect.poll(() => request.failure()?.errorText).toBe('net::ERR_NAME_NOT_RESOLVED');
        await page.context().close();
    });
}
