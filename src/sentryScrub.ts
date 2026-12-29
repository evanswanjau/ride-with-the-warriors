/**
 * Keeps rider personal data out of error reports: no user, IP, cookies, headers or request body;
 * addresses lose their query string and the tokens in /join/<token>, /pay/<token> and /unsubscribe/<id>;
 * emails, phone numbers and ID-like numbers in messages and breadcrumbs become [redacted].
 * Kept apart from sentry.ts so it is tested without the SDK.
 */
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const NUMBER = /\+?\d[\d\s-]{5,}\d/g;
const TOKEN_PATH = /\/(join|pay|unsubscribe)\/[^/?#\s]+/g;

export const scrubText = (text: string) => text.replace(EMAIL, '[redacted]').replace(NUMBER, '[redacted]');

/** An address without its query, hash or one-time token. */
export function scrubUrl(url: string): string {
    return url.split(/[?#]/)[0].replace(TOKEN_PATH, '/$1/[token]');
}

interface ScrubbableEvent {
    user?: unknown;
    request?: { url?: string; query_string?: unknown; cookies?: unknown; headers?: unknown; data?: unknown };
    message?: string;
    exception?: { values?: { value?: string }[] };
    breadcrumbs?: { message?: string; data?: Record<string, unknown> }[];
    extra?: unknown;
}

export function scrubEvent<E extends ScrubbableEvent>(event: E): E {
    delete event.user;
    delete event.extra;
    if (event.request) {
        event.request = event.request.url ? { url: scrubUrl(event.request.url) } : {};
    }
    if (event.message) event.message = scrubText(event.message);
    for (const v of event.exception?.values ?? []) if (v.value) v.value = scrubText(v.value);
    for (const b of event.breadcrumbs ?? []) {
        if (b.message) b.message = scrubText(scrubUrl(b.message));
        if (b.data) {
            const { url, from, to, method, status_code } = b.data as Record<string, unknown>;
            b.data = Object.fromEntries(Object.entries({ url, from, to, method, status_code })
                .filter(([, v]) => v !== undefined)
                .map(([k, v]) => [k, typeof v === 'string' ? scrubUrl(v) : v]));
        }
    }
    return event;
}
