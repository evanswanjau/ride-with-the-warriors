/**
 * Error tracking, for the test website only: it starts when VITE_APP_ENV is 'uat' and
 * VITE_SENTRY_DSN is set at build time, so local runs and the live website send nothing.
 * No rider personal data leaves the browser: no default PII, no session replay, and every
 * event goes through scrubEvent (sentryScrub.ts) first.
 *
 * The SDK is loaded as its own chunk once the page is idle, so it stays out of
 * the entry bundle and off the critical path.
 */
import { scrubEvent } from './sentryScrub';
import { whenIdle } from './utils/idle';

/** Only the test website reports errors. */
export const sentryEnabled = (env: Record<string, string | undefined>) => !!env.VITE_SENTRY_DSN && env.VITE_APP_ENV === 'uat';

export function startSentry(): void {
    if (!sentryEnabled(import.meta.env)) return;
    const dsn = import.meta.env.VITE_SENTRY_DSN as string;
    whenIdle(() => {
        import('@sentry/react')
            .then((Sentry) => {
                Sentry.init({
                    dsn,
                    environment: 'uat',
                    sendDefaultPii: false,
                    tracesSampleRate: 0.1,
                    beforeSend: event => scrubEvent(event),
                    beforeBreadcrumb: crumb => (crumb.category === 'ui.input' ? null : crumb),
                });
            })
            .catch(() => {
                /* the site works without error tracking */
            });
    });
}
