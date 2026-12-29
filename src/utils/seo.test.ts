import { describe, expect, it } from 'vitest';
import indexHtml from '../../index.html?raw';
import app from '../App.tsx?raw';
import { isKnownPath, OG_IMAGE, pageMeta, ROUTE_PATHS } from './seo';

describe('known addresses', () => {
    it('lists every top-level route in App.tsx', () => {
        const routes = [...app.matchAll(/<Route path="(\/[^"]*)"/g)].map(m => m[1]);
        expect(routes.length).toBeGreaterThan(20);
        for (const r of routes) expect(ROUTE_PATHS.includes(r === '/account' ? '/account/*' : r), r).toBe(true);
    });

    it('knows the pages and their screens, and not a mistyped address', () => {
        for (const p of ['/', '/faqs', '/account', '/account/entries/g-1', '/register', '/register/riders', '/pay/abc', '/admin/bibs']) {
            expect(isKnownPath(p), p).toBe(true);
        }
        for (const p of ['/no-such-page', '/sponsors', '/faq', '/pay']) expect(isKnownPath(p), p).toBe(false);
    });
});

describe('page tags', () => {
    it('index.html holds one set: one canonical, one description, one preview picture', () => {
        const count = (re: RegExp) => (indexHtml.match(re) ?? []).length;
        expect(count(/rel="canonical"/g)).toBe(1);
        expect(count(/name="description"/g)).toBe(1);
        expect(count(/property="og:image"/g)).toBe(1);
        expect(indexHtml).toContain(`<meta property="og:image" content="${OG_IMAGE.url}" />`);
        expect(indexHtml).toContain('<meta property="og:image:width" content="1200" />');
        expect(indexHtml).toContain('<meta property="og:image:height" content="630" />');
    });

    it('the preview picture is the approved home hero, cut to 1200x630', () => {
        expect(OG_IMAGE.url).toContain('rwtw-2026-028');
        expect(OG_IMAGE.url).toContain('w_1200,h_630');
    });

    it('keeps private pages out of search', () => {
        for (const p of ['/account', '/account/tickets', '/payment/r1', '/pay/tok', '/join/tok', '/unsubscribe/tok', '/success/r1', '/admin', '/admin/bibs']) {
            expect(pageMeta(p, 2027).noindex, p).toBe(true);
            expect(pageMeta(p, 2027).canonical, p).toBeNull();
        }
        expect(JSON.stringify(pageMeta('/pay/secret-token', 2027))).not.toContain('secret-token');
        for (const p of ['/', '/faqs', '/register', '/circuits', '/privacy-policy']) expect(pageMeta(p, 2027).noindex, p).toBe(false);
    });

    it('gives each page its own canonical and title', () => {
        expect(pageMeta('/faqs', 2027)).toMatchObject({
            title: 'Frequently Asked Questions',
            canonical: 'https://airbornefraternity.org/ride-with-the-warriors/faqs',
            siteName: 'Ride With The Warriors 2027',
        });
        expect(pageMeta('/', 2027)).toMatchObject({ title: 'Ride With The Warriors 2027', canonical: 'https://airbornefraternity.org/ride-with-the-warriors/' });
        expect(pageMeta('/register/riders', null).title).toBe('Register – Who Is Riding');
    });
});
