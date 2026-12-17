import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Card } from './Card';
import { Chip } from './Chip';
import { PictureSlot } from './Slot';

describe('Card', () => {
    it('puts a photo flush on top, before the body', () => {
        const m = renderToStaticMarkup(<Card photo={<img alt="Riders" src="/a.jpg" />}>Body</Card>);
        expect(m.indexOf('<img')).toBeLessThan(m.indexOf('k-card__body'));
        expect(m).toContain('k-card--photo');
    });

    it('hole and edge are opt-in', () => {
        const plain = renderToStaticMarkup(<Card>x</Card>);
        expect(plain).not.toContain('k-card--hole');
        expect(plain).not.toContain('k-card--edge');
        expect(renderToStaticMarkup(<Card hole>x</Card>)).toContain('k-card--hole');
        expect(renderToStaticMarkup(<Card edge>x</Card>)).toContain('k-card--edge');
    });

    it('renders as the element asked for', () => {
        expect(renderToStaticMarkup(<Card as="article">x</Card>)).toMatch(/^<article /);
    });
});

describe('Chip and PictureSlot', () => {
    it('Chip wraps its text in one span.k-chip', () => {
        expect(renderToStaticMarkup(<Chip>Competitive</Chip>)).toBe('<span class="k-chip">Competitive</span>');
    });

    it('PictureSlot is a labelled image box with its ratio', () => {
        const m = renderToStaticMarkup(<PictureSlot label="Partner logo" ratio="3 / 1" />);
        expect(m).toContain('role="img"');
        expect(m).toContain('aria-label="Partner logo"');
        expect(m).toContain('aspect-ratio:3 / 1');
        expect(m).toContain('>Partner logo<');
    });
});
