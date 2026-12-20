import { describe, expect, it, vi } from 'vitest';
// Unit tests run in Node: the bits of a browser the pages touch while rendering.
vi.hoisted(() => {
    const store = new Map<string, string>();
    Object.assign(globalThis, {
        window: { location: { origin: 'http://test', pathname: '/', search: '' }, addEventListener: () => undefined, removeEventListener: () => undefined },
        localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) },
        document: { documentElement: { getAttribute: () => 'dark' } },
    });
});

import { prerenderToNodeStream } from 'react-dom/static';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { AuthProvider } from '../context/AuthContext';
import { pageMeta } from '../utils/seo';

async function render(path: string) {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    const { prelude } = await prerenderToNodeStream(
        <MemoryRouter initialEntries={[path]}><AuthProvider><App /></AuthProvider></MemoryRouter>,
    );
    let html = '';
    for await (const chunk of prelude) html += String(chunk);
    vi.unstubAllGlobals();
    return { html };
}

describe('an address the site does not have', () => {
    it('shows the Page Not Found page, not a blank page, and keeps it out of search', async () => {
        const { html } = await render('/no-such-page');
        expect(html).toContain('data-testid="not-found"');
        expect(html).toContain('This page does not exist.');
        const meta = pageMeta('/no-such-page', 2027);
        expect(meta).toMatchObject({ title: 'Page Not Found', noindex: true, canonical: null });
    }, 20000);

    it('leaves real pages alone', async () => {
        const { html } = await render('/terms-and-conditions');
        expect(html).not.toContain('data-testid="not-found"');
    }, 20000);
});
