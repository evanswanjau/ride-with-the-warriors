import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RouteProgress } from './Progress';

describe('RouteProgress', () => {
    const m = renderToStaticMarkup(<RouteProgress step={3} />);

    it('names the step', () => {
        expect(m).toMatch(/<svg [^>]*role="img"[^>]*aria-label="Step 3 of 4: Riders"/);
    });

    it('fills the road two thirds of the way', () => {
        expect(m).toMatch(/stroke="var\(--color-road\)"[^>]*stroke-dasharray="267 400"/);
    });

    it('past and current pins are logo green, the current one larger', () => {
        const circles = [...m.matchAll(/<circle [^>]*>/g)].map((c) => c[0]);
        expect(circles).toHaveLength(4);
        expect(circles.filter((c) => c.includes('fill="var(--color-road)"'))).toHaveLength(3);
        expect(circles[2]).toContain('r="10"');
        expect(circles[0]).toContain('r="7"');
    });

    it('labels are HTML, not scaled SVG text, so they never shrink below 13px', () => {
        expect(m).not.toContain('<text');
        expect(m).toMatch(/<span class="k-progress__label k-progress__label--on">Riders<\/span>/);
        expect(m.match(/class="k-progress__label(?: [^"]*)?"/g)).toHaveLength(4);
    });

    it('the hidden list marks the current step', () => {
        expect(m).toMatch(/<li aria-current="step">Riders<\/li>/);
    });

    it('step 1 has no travelled road', () => {
        expect(renderToStaticMarkup(<RouteProgress step={1} />)).toContain('stroke-dasharray="0 400"');
    });
});
