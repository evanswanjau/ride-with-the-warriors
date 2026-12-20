import { afterEach, describe, expect, it, vi } from 'vitest';
import { gaPageLocation, trackPageView } from './analytics';

afterEach(() => vi.unstubAllGlobals());

describe('Google Analytics page views', () => {
    it('never sends the token of a pay or join link', () => {
        expect(gaPageLocation('https://x.test/ride-with-the-warriors/pay/abc123XYZ')).toBe('https://x.test/ride-with-the-warriors/pay/[token]');
        expect(gaPageLocation('https://x.test/join/Zx-9_q?ref=k')).toBe('https://x.test/join/[token]');
    });

    it('keeps campaign tags and drops every other query and the hash', () => {
        expect(gaPageLocation('https://x.test/faqs?utm_source=wa&phone=0712345678&gclid=g1#q3')).toBe('https://x.test/faqs?utm_source=wa&gclid=g1');
        expect(gaPageLocation('https://x.test/account?year=2027')).toBe('https://x.test/account');
    });

    it('sends the scrubbed address on every page view', () => {
        const gtag = vi.fn();
        vi.stubGlobal('window', { gtag });
        trackPageView('https://x.test/pay/secret-token?x=1', 'Payment');
        expect(gtag).toHaveBeenCalledWith('set', { page_location: 'https://x.test/pay/[token]', page_path: '/pay/[token]' });
        expect(gtag).toHaveBeenCalledWith('event', 'page_view', { page_location: 'https://x.test/pay/[token]', page_path: '/pay/[token]', page_title: 'Payment' });
        expect(JSON.stringify(gtag.mock.calls)).not.toContain('secret-token');
    });

    it('does nothing when GA is not on the page', () => {
        vi.stubGlobal('window', {});
        expect(() => trackPageView('https://x.test/', 'Home')).not.toThrow();
    });

    it('index.html turns off automatic page views and starts GA with a scrubbed address', async () => {
        const html = (await import('../index.html?raw')).default;
        expect(html).toContain('send_page_view: false');
        expect(html).toMatch(/page_location: .*\(join\|pay\)/);
    });
});
