import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import { isKnownPath, ROUTE_PATHS } from './seo';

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
