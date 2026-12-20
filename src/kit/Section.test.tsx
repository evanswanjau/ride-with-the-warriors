import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Contours } from './Contours';
import { GiantType } from './GiantType';
import { Em, Eyebrow, Headline, Section } from './Section';

describe('Section, Eyebrow, Headline', () => {
    it('dark section has both classes', () => {
        expect(renderToStaticMarkup(<Section tone="dark">x</Section>)).toMatch(/^<section class="k-sec k-dark"/);
        expect(renderToStaticMarkup(<Section>x</Section>)).toMatch(/^<section class="k-sec"/);
    });

    it('Eyebrow is a p.k-eye', () => {
        expect(renderToStaticMarkup(<Eyebrow>Ride day</Eyebrow>)).toBe('<p class="k-eye">Ride day</p>');
    });

    it('hero headline is an h1 with one green word', () => {
        const m = renderToStaticMarkup(<Headline as="h1" size="hero">Ride for the <Em>warrior</Em> within</Headline>);
        expect(m).toBe('<h1 class="k-h-hero">Ride for the <span class="k-em">warrior</span> within</h1>');
    });

    it('refuses two green words', () => {
        expect(() =>
            renderToStaticMarkup(<Headline size="section"><Em>Two</Em> green <Em>words</Em></Headline>),
        ).toThrow('One green word per headline');
    });
});

describe('GiantType and Contours', () => {
    it('GiantType repeats its text and is hidden from screen readers', () => {
        const m = renderToStaticMarkup(<GiantType text="120 · 60 · " />);
        expect(m.match(/>120 · 60 · </g)).toHaveLength(2);
        expect(m).toMatch(/^<div [^>]*aria-hidden="true"/);
    });

    it('GiantType takes a loop length', () => {
        expect(renderToStaticMarkup(<GiantType text="x" seconds={40} />)).toContain('animation-duration:40s');
    });

    it('Contours draws one sage line per step', () => {
        const m = renderToStaticMarkup(<Contours lines={10} step={76} />);
        expect(m.match(/<path /g)).toHaveLength(10);
        expect(m).toContain('stroke="var(--color-sage)"');
        expect(m).toMatch(/^<svg [^>]*aria-hidden="true"/);
    });
});
