import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactNode } from 'react';
import { StaticRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { TagButton, TagLink } from './Tag';
import { TextLink } from './TextLink';

const html = (node: ReactNode) => renderToStaticMarkup(<StaticRouter location="/">{node}</StaticRouter>);
const classes = (markup: string) => (markup.match(/class="([^"]*)"/)?.[1] ?? '').split(' ');

describe('TagButton', () => {
    it('is a main tag by default', () => {
        const c = classes(html(<TagButton>Pay KES 9,000</TagButton>));
        expect(c).toContain('k-tag');
        expect(c).not.toContain('k-tag--gold');
        expect(c).not.toContain('k-tag--line');
    });

    it('has gold, outline, small and full variants', () => {
        expect(classes(html(<TagButton variant="gold">Go</TagButton>))).toContain('k-tag--gold');
        expect(classes(html(<TagButton variant="outline">Go</TagButton>))).toContain('k-tag--line');
        expect(classes(html(<TagButton small>Go</TagButton>))).toContain('k-tag--sm');
        expect(classes(html(<TagButton full>Go</TagButton>))).toContain('k-tag--full');
    });

    it('waiting is disabled, busy and dashed', () => {
        const m = html(<TagButton waiting>Waiting for your PIN</TagButton>);
        expect(m).toContain('disabled=""');
        expect(m).toContain('aria-busy="true"');
        expect(classes(m)).toContain('k-tag--wait');
    });

    it('is type="button" unless told otherwise', () => {
        expect(html(<TagButton>Go</TagButton>)).toContain('type="button"');
        expect(html(<TagButton type="submit">Go</TagButton>)).toContain('type="submit"');
    });
});

describe('TagLink and TextLink', () => {
    it('TagLink is a router link with the tag look', () => {
        const m = html(<TagLink to="/register" variant="gold">Register for 9 May</TagLink>);
        expect(m).toMatch(/^<a [^>]*href="\/register"/);
        expect(classes(m)).toEqual(expect.arrayContaining(['k-tag', 'k-tag--gold']));
    });

    it('TextLink has the yellow-underline class', () => {
        const m = html(<TextLink to="/circuits">See the routes</TextLink>);
        expect(m).toMatch(/href="\/circuits"/);
        expect(classes(m)).toContain('k-link');
    });
});
