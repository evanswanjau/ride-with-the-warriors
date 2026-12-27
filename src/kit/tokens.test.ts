/** The Route tokens (guide section 10) are in the Tailwind theme, and the guide's contrast table holds. */
/// <reference types="node" />
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast';

const css = fs.readFileSync(new URL('../index.css', import.meta.url), 'utf8');
const theme = css.match(/@theme\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
const token = (name: string) => theme.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();

const COLOURS: Record<string, string> = {
    paper: '#eef0e4',
    ink: '#10281a',
    green: '#1f6b3a',
    logo: '#477537',
    'logo-light': '#8fd175',
    warn: '#e08a00',
    finish: '#2fa35a',
    white: '#ffffff',
    'body-2': '#2c4433',
    muted: '#3f5745',
    sage: '#c9d3b6',
    outline: '#b9c5a3',
    'outline-dark': '#24533a',
    slot: '#dfe4d0',
    'slot-line': '#8a9a7c',
    error: '#b3261e',
    deep: '#0a1b11',
};

describe('Route tokens', () => {
    it.each(Object.entries(COLOURS))('--color-%s is %s', (name, hex) => {
        expect(token(`color-${name}`)).toBe(hex);
    });

    it('has the three Route fonts and the radii', () => {
        expect(token('font-display')).toMatch(/^"Unbounded"/);
        expect(token('font-sans')).toMatch(/^"Bricolage Grotesque"/);
        expect(token('font-mono')).toMatch(/^"IBM Plex Mono"/);
        expect(token('radius-tag')).toBe('16px');
        expect(token('radius-tag-sm')).toBe('11px');
        expect(token('radius-card')).toBe('20px');
        expect(token('radius-option')).toBe('18px');
        expect(token('radius-input')).toBe('14px');
    });

    it('keeps the old fonts under legacy names', () => {
        expect(token('font-legacy-display')).toMatch(/^"Barlow Condensed"/);
        expect(token('font-legacy-sans')).toMatch(/^"Barlow"/);
        expect(token('font-legacy-mono')).toMatch(/^"JetBrains Mono"/);
    });
});

describe('contrastRatio matches the guide table', () => {
    const c = COLOURS;
    it.each([
        ['ink on paper', c.ink, c.paper, 13.6],
        ['lighter logo green on ink', c['logo-light'], c.ink, 8.6],
        ['ink on lighter logo green', c.ink, c['logo-light'], 8.6],
        ['logo green on paper', c.logo, c.paper, 4.7],
        ['sage on ink', c.sage, c.ink, 10.1],
        ['body 2 on paper', c['body-2'], c.paper, 9.2],
        ['muted on paper', c.muted, c.paper, 6.8],
        ['green on paper', c.green, c.paper, 5.7],
        ['error on paper', c.error, c.paper, 5.7],
        ['finish on ink', c.finish, c.ink, 4.9],
    ])('%s is %s', (_name, fg, bg, ratio) => {
        expect(contrastRatio(fg, bg)).toBeCloseTo(ratio, 1);
        expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
    });

    it('neither logo green works as text on the other ground', () => {
        expect(contrastRatio(c['logo-light'], c.paper)).toBeLessThan(2);
        expect(contrastRatio(c.logo, c.ink)).toBeLessThan(3);
    });

    it('the road is the exact green, and the lighter one on dark sections', () => {
        expect(token('color-road')).toBe('var(--color-logo)');
        const kit = fs.readFileSync(new URL('./kit.css', import.meta.url), 'utf8');
        expect(kit).toContain('.k-dark { --color-road: var(--color-logo-light); }');
    });
});
