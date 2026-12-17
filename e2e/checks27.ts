/**
 * Checks every page in The Route look must pass (docs/RWTW27_BUILD_PLAN.md, "Checks that run
 * at every stage"). Used by e2e/look27.spec.ts (full stack) and e2e-perf/kit.spec.ts (built site).
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/** Nothing scrolls sideways on a 360px-wide phone. */
export async function expectNoSideScroll(page: Page) {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.reload();
    await page.waitForLoadState('networkidle');
    const wide = await page.evaluate(() => {
        const limit = document.documentElement.clientWidth;
        const culprits = [...document.querySelectorAll<HTMLElement>('body *')]
            .filter((el) => {
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.right <= limit + 1) return false;
                // Inside something that clips or scrolls on purpose (a scroll row, the photo strip): fine.
                for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
                    const o = getComputedStyle(p).overflowX;
                    if (o === 'hidden' || o === 'auto' || o === 'scroll' || o === 'clip') return false;
                }
                return true;
            })
            .slice(0, 5)
            .map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
        return { scrollWidth: document.documentElement.scrollWidth, limit, culprits };
    });
    expect(wide.scrollWidth, `sideways scroll at 360px, caused by: ${wide.culprits.join(', ')}`).toBeLessThanOrEqual(wide.limit);
}

/**
 * Every control is at least 44px tall. Links inside a sentence are exempt, as in WCAG 2.5.8.
 * Run on a phone-sized viewport.
 */
export async function expectTapTargets(page: Page, scope = 'main, header, footer') {
    const small = await page.evaluate((sel) => {
        const roots = [...document.querySelectorAll(sel)];
        const controls = roots.flatMap((r) => [...r.querySelectorAll<HTMLElement>('a[href], button, input:not([type=hidden]), select, textarea, [role=button]')]);
        return controls
            .filter((el) => {
                const r = el.getBoundingClientRect();
                if (r.width === 0 && r.height === 0) return false; // not shown
                if (el.closest('p, li > p, [data-inline-links]') && el.tagName === 'A') return false;
                // A radio or checkbox counts its label as the target.
                const target = (el.matches('input[type=radio], input[type=checkbox]') && el.closest('label')) || el;
                return target.getBoundingClientRect().height < 44;
            })
            .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}" ${Math.round(el.getBoundingClientRect().height)}px`);
    }, scope);
    expect(small, 'controls under 44px tall').toEqual([]);
}

/** With reduce-motion asked for, nothing moves: no running CSS animation and no SVG animateMotion. */
export async function expectMotionOff(page: Page) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    const moving = await page.evaluate(() => ({
        animations: document.getAnimations().filter((a) => a.playState === 'running').map((a) => (a as CSSAnimation).animationName ?? 'animation'),
        svgMotion: document.querySelectorAll('animateMotion').length,
    }));
    expect(moving).toEqual({ animations: [], svgMotion: 0 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
}

/** All text passes 4.5:1 (axe color-contrast rule). */
export async function expectContrast(page: Page) {
    const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
    const failures = results.violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(' ')}: ${n.failureSummary?.split('\n')[1]?.trim()}`));
    expect(failures, 'text below 4.5:1').toEqual([]);
}

/** No visible text renders below 13px, including SVG text scaled down by its viewBox (guide type rule 3). */
export async function expectMinTextSize(page: Page, scope = 'main') {
    const tiny = await page.evaluate((sel) => {
        const out: string[] = [];
        for (const root of document.querySelectorAll(sel)) {
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            for (let n = walker.nextNode(); n; n = walker.nextNode()) {
                const el = n.parentElement;
                if (!el || !n.textContent?.trim() || el.closest('.k-sr-only')) continue;
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) continue;
                let px = parseFloat(getComputedStyle(el).fontSize);
                if (el instanceof SVGElement) {
                    const ctm = (el as SVGGraphicsElement).getScreenCTM?.();
                    if (ctm) px *= Math.hypot(ctm.a, ctm.b);
                }
                if (px < 12.95) out.push(`"${n.textContent.trim().slice(0, 30)}" ${px.toFixed(1)}px`);
            }
        }
        return out;
    }, scope);
    expect(tiny, 'text under 13px').toEqual([]);
}
