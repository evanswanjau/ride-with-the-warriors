// @vitest-environment jsdom
/** No test loads Google's script: jsdom does not fetch scripts, and what is sent is read from dataLayer. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gaPageLocation, isCounted } from './analytics';

const LIVE = 'https://airbornefraternity.org/ride-with-the-warriors';
const OFF = 'ga-disable-G-HY5HLFK1QL';

describe('which pages are counted', () => {
    it.each([
        `${LIVE}/`, LIVE, `${LIVE}/faqs`,
        'https://www.airbornefraternity.org/ride-with-the-warriors/faqs',
        'https://airbornefraternity.org/faqs', // built without the folder
        `${LIVE}/login`, `${LIVE}/account/entries`, `${LIVE}/payment/12`, `${LIVE}/pay/abc`, `${LIVE}/join/abc`,
        `${LIVE}/administrators`,
    ])('counts %s', href => expect(isCounted(href)).toBe(true));

    it.each([
        'http://localhost:5173/', 'http://127.0.0.1:4173/ride-with-the-warriors/', 'http://192.168.1.20:5173/faqs',
        'https://rwtw.vercel.app/', 'https://rwtw-git-develop-team.vercel.app/faqs',
        'https://airbornefraternity.com/ride-with-the-warriors/faqs', // not our address
        'https://api.airbornefraternity.org/', 'https://airbornefraternity.org.example.com/', 'https://notairbornefraternity.org/',
        `${LIVE}/admin`, `${LIVE}/admin/`, `${LIVE}/admin/events?year=2027`, `${LIVE}/admin/invite/abc`, `${LIVE}/Admin/payments`,
        'https://www.airbornefraternity.org/ride-with-the-warriors/admin', 'https://airbornefraternity.org/admin/events',
    ])('does not count %s', href => expect(isCounted(href)).toBe(false));
});

describe('the address Google is given', () => {
    it('never has the token of a pay or join link', () => {
        expect(gaPageLocation('https://x.test/ride-with-the-warriors/pay/abc123XYZ')).toBe('https://x.test/ride-with-the-warriors/pay/[token]');
        expect(gaPageLocation('https://x.test/join/Zx-9_q?ref=k')).toBe('https://x.test/join/[token]');
        expect(gaPageLocation('https://x.test/unsubscribe/Zx-9_q')).toBe('https://x.test/unsubscribe/[token]');
    });

    it('keeps campaign tags and drops every other query and the hash', () => {
        expect(gaPageLocation('https://x.test/faqs?utm_source=wa&phone=0712345678&gclid=g1#q3')).toBe('https://x.test/faqs?utm_source=wa&gclid=g1');
        expect(gaPageLocation('https://x.test/account?year=2027')).toBe('https://x.test/account');
    });
});

describe('a visit', () => {
    let analytics: typeof import('./analytics');
    let address: URL;
    const flags = window as unknown as Record<string, unknown>;

    /** What a page does when it opens: the address changes, then the app reports it. */
    const open = (href: string) => { address.href = href; analytics.trackPageView(href, 'Title'); };
    const arrive = (href: string) => { address = new URL(href); vi.stubGlobal('location', address); analytics.startAnalytics(); open(href); };
    const sent = () => (window.dataLayer ?? []).map(a => [...(a as IArguments)]);
    const views = () => sent().filter(a => a[1] === 'page_view').map(a => (a[2] as { page_path: string }).page_path);
    const scripts = () => document.querySelectorAll('script[src*="googletagmanager"]').length;
    const touch = () => window.dispatchEvent(new Event('pointerdown'));

    beforeEach(async () => {
        vi.useFakeTimers();
        vi.resetModules();
        analytics = await import('./analytics');
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
        delete window.dataLayer;
        delete window.gtag;
        delete flags[OFF];
        document.head.innerHTML = '';
    });

    it('to the live site sends one view per page and fetches the script once, at the first touch', () => {
        arrive(`${LIVE}/`);
        expect(scripts()).toBe(0);
        touch();
        open(`${LIVE}/faqs`);
        touch();
        expect(scripts()).toBe(1);
        expect(views()).toEqual(['/ride-with-the-warriors/', '/ride-with-the-warriors/faqs']);
        expect(sent().filter(a => a[0] === 'config')).toEqual([['config', 'G-HY5HLFK1QL', { send_page_view: false, page_location: `${LIVE}/` }]]);
        expect(flags[OFF]).toBe(false);
    });

    it('that touches nothing gets the script 5 seconds after load', () => {
        arrive(`${LIVE}/`);
        vi.advanceTimersByTime(4900);
        expect(scripts()).toBe(0);
        vi.advanceTimersByTime(200);
        expect(scripts()).toBe(1);
    });

    it('to a pay link keeps its token in the browser', () => {
        arrive(`${LIVE}/pay/secret-token?x=1`);
        expect(views()).toEqual(['/ride-with-the-warriors/pay/[token]']);
        expect(JSON.stringify(sent())).not.toContain('secret-token');
    });

    it.each(['http://localhost:5173/', 'https://rwtw.vercel.app/faqs'])('to %s has no Google at all', href => {
        arrive(href);
        touch();
        vi.advanceTimersByTime(6000);
        expect([window.gtag, window.dataLayer, scripts()]).toEqual([undefined, undefined, 0]);
    });

    it('that starts in admin has nothing sent or fetched there; the public page after it counts', () => {
        arrive(`${LIVE}/admin/events`);
        touch();
        vi.advanceTimersByTime(6000);
        expect([sent(), scripts(), flags[OFF]]).toEqual([[], 0, true]);

        open(`${LIVE}/faqs`);
        expect(views()).toEqual(['/ride-with-the-warriors/faqs']);
        expect([scripts(), flags[OFF]]).toEqual([1, false]);
        expect(JSON.stringify(sent())).not.toContain('admin');
    });

    it('that goes from a public page into admin and back turns Google off in between', () => {
        arrive(`${LIVE}/`);
        touch();
        const before = sent().length;
        open(`${LIVE}/admin`);
        expect([sent().length, flags[OFF]]).toEqual([before, true]);
        open(`${LIVE}/about`);
        expect(views()).toEqual(['/ride-with-the-warriors/', '/ride-with-the-warriors/about']);
        expect(flags[OFF]).toBe(false);
    });
});

it('index.html has no Google Analytics of its own', async () => {
    const html = (await import('../index.html?raw')).default;
    expect(html).not.toMatch(/gtag|googletagmanager|G-HY5/);
});
