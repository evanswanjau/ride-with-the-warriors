import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Highlight } from '../data/highlights';
import { Photo } from './Photo';
import { PhotoStrip } from './PhotoStrip';

const photo: Highlight = { year: 2026, src: 'https://res.cloudinary.com/x/a.jpg', alt: 'Two riders smiling', width: 1200, height: 800 };

describe('Photo', () => {
    it('keeps its frame and slot colour even if the image fails', () => {
        const m = renderToStaticMarkup(<Photo photo={photo} ratio="4 / 5" />);
        expect(m).toMatch(/^<div class="k-photo"[^>]*style="[^"]*aspect-ratio:4 \/ 5/);
        expect(m).toContain('background-color:var(--color-slot)');
        expect(m).toContain('alt="Two riders smiling"');
        expect(m).toContain('loading="lazy"');
        expect(m).toContain('data-year="2026"');
    });

    it('eager photos load first, not lazily', () => {
        const m = renderToStaticMarkup(<Photo photo={photo} ratio="1" eager />);
        expect(m).toContain('fetchPriority="high"');
        expect(m).not.toContain('loading="lazy"');
    });
});

describe('PhotoStrip', () => {
    it('repeats the row once, hidden, for a seamless loop', () => {
        const five = Array.from({ length: 5 }, (_, i) => ({ ...photo, alt: `Photo ${i}` }));
        const m = renderToStaticMarkup(<PhotoStrip photos={five} tile={{ w: 330, h: 410 }} />);
        expect(m.match(/<img /g)).toHaveLength(10);
        expect(m.match(/alt=""/g)).toHaveLength(5);
        expect(m).toContain('aria-label="Photos from the ride"');
        expect(m).toMatch(/<div [^>]*aria-hidden="true"[^>]*>(?:(?!aria-hidden).)*alt=""/);
    });
});
