import { describe, expect, it } from 'vitest';
import { scrubEvent, scrubText, scrubUrl } from './sentryScrub';

describe('sentry scrub', () => {
    it('drops query strings and one-time tokens from addresses', () => {
        expect(scrubUrl('https://x.test/pay/abc123?phone=0712345678#top')).toBe('https://x.test/pay/[token]');
        expect(scrubUrl('/join/Zx-9_q/extra')).toBe('/join/[token]/extra');
        expect(scrubUrl('http://api.test/api/v1/unsubscribe/Ab_9-x')).toBe('http://api.test/api/v1/unsubscribe/[token]');
        expect(scrubUrl('/register/riders')).toBe('/register/riders');
    });

    it('redacts emails, phone numbers and ID numbers in text', () => {
        expect(scrubText('No rider jane@test.local 0712 345 678 id 30000002')).toBe('No rider [redacted] [redacted] id [redacted]');
        expect(scrubText('Step 3 of 4')).toBe('Step 3 of 4');
    });

    it('removes the user, request body, headers and breadcrumb payloads', () => {
        const out = scrubEvent({
            user: { email: 'a@b.co', ip_address: '1.2.3.4' },
            extra: { draft: { firstName: 'Jane' } },
            request: { url: 'https://x.test/account?year=2027', headers: { Authorization: 'Bearer t' }, data: '{"phone":"0712345678"}', cookies: 'c' },
            message: 'Failed for 254712345678',
            exception: { values: [{ value: 'Bad email jane@test.local' }] },
            breadcrumbs: [{ message: 'GET /pay/tok123?x=1', data: { url: '/api/v1/me?email=a@b.co', method: 'GET', body: '{"idNumber":"1234567"}' } }],
        });
        expect(out.user).toBeUndefined();
        expect(out.extra).toBeUndefined();
        expect(out.request).toEqual({ url: 'https://x.test/account' });
        expect(out.message).toBe('Failed for [redacted]');
        expect(out.exception?.values?.[0].value).toBe('Bad email [redacted]');
        expect(out.breadcrumbs?.[0]).toEqual({ message: 'GET /pay/[token]', data: { url: '/api/v1/me', method: 'GET' } });
    });
});

describe('sentryEnabled', () => {
    it('is on only for the test website with a DSN', async () => {
        const { sentryEnabled } = await import('./sentry');
        expect(sentryEnabled({ VITE_SENTRY_DSN: 'https://k@o.ingest/1', VITE_APP_ENV: 'uat' })).toBe(true);
        expect(sentryEnabled({ VITE_SENTRY_DSN: 'https://k@o.ingest/1', VITE_APP_ENV: 'production' })).toBe(false);
        expect(sentryEnabled({ VITE_SENTRY_DSN: 'https://k@o.ingest/1', VITE_APP_ENV: 'local' })).toBe(false);
        expect(sentryEnabled({ VITE_APP_ENV: 'uat' })).toBe(false);
    });
});
