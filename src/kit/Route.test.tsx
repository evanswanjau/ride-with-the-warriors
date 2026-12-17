import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MapTag, MiniRoute, Pin, RouteLine } from './Route';

describe('RouteLine', () => {
    const m = renderToStaticMarkup(<RouteLine d="M0 0 L10 10" viewBox="0 0 10 10" />);
    const paths = [...m.matchAll(/<path [^>]*>/g)].map((p) => p[0]);

    it('is two strokes on one path: ink 13 under road 7, round caps', () => {
        expect(paths).toHaveLength(2);
        expect(paths[0]).toContain('d="M0 0 L10 10"');
        expect(paths[1]).toContain('d="M0 0 L10 10"');
        expect(paths[0]).toContain('stroke="var(--color-ink)"');
        expect(paths[0]).toContain('stroke-width="13"');
        expect(paths[1]).toContain('stroke="var(--color-road)"');
        expect(paths[1]).toContain('stroke-width="7"');
        for (const p of paths) expect(p).toContain('stroke-linecap="round"');
    });

    it('is decoration for screen readers', () => {
        expect(m).toMatch(/^<svg [^>]*aria-hidden="true"/);
    });

    it('draw adds the draw class with a fixed path length', () => {
        const d = renderToStaticMarkup(<RouteLine d="M0 0 L10 10" viewBox="0 0 10 10" draw />);
        expect(d).toMatch(/class="k-route-draw"[^>]*pathLength="1000"|pathLength="1000"[^>]*class="k-route-draw"/);
    });

    it('the dot travels with animateMotion, and sits still when reduced', () => {
        const moving = renderToStaticMarkup(<RouteLine d="M0 0 L10 10" viewBox="0 0 10 10" dot={{ dur: '11s' }} />);
        expect(moving).toMatch(/<animateMotion[^>]*dur="11s"/);
        const still = renderToStaticMarkup(<RouteLine d="M0 0 L10 10" viewBox="0 0 10 10" dot={{ dur: '11s' }} reduced />);
        expect(still).not.toContain('animateMotion');
        expect(still).toContain('k-route-dot');
    });
});

describe('Pin, MapTag, MiniRoute', () => {
    it('Pin is yellow with an ink ring, finish green when finish', () => {
        const p = renderToStaticMarkup(<svg><Pin x={5} y={6} /></svg>);
        expect(p).toMatch(/<circle[^>]*class="k-pin"[^>]*cx="5"[^>]*cy="6"[^>]*r="12"[^>]*fill="var\(--color-road\)"[^>]*stroke="var\(--color-ink\)"/);
        expect(renderToStaticMarkup(<svg><Pin x={0} y={0} finish /></svg>)).toContain('fill="var(--color-finish)"');
    });

    it('MapTag is sized from its longer line', () => {
        const t = renderToStaticMarkup(<svg><MapTag x={0} y={0} top="START" bottom="Ulinzi Sports Complex" /></svg>);
        expect(t).toContain(`width="${21 * 8.8 + 22}"`);
        expect(t).toContain('>START<');
        expect(t).toContain('>Ulinzi Sports Complex<');
    });

    it('MiniRoute is a labelled image', () => {
        const r = renderToStaticMarkup(<MiniRoute d="M10 44 L210 18" label="Route line for the Blitz Circuit" />);
        expect(r).toMatch(/^<svg [^>]*role="img"/);
        expect(r).toContain('aria-label="Route line for the Blitz Circuit"');
        expect(r).toContain('viewBox="0 0 220 56"');
    });
});
