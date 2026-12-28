/**
 * Google Analytics page views without private data. index.html starts GA with automatic page
 * views off and a scrubbed address; PageViews (App.tsx) sends one page view per page, also on
 * in-app navigation. The /join/<token> and /pay/<token> links are keys to an entry, so their
 * token never leaves the browser (as in sentryScrub.ts); of the query only campaign tags stay.
 */
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { scrubUrl } from './sentryScrub';

declare global {
    interface Window { gtag?: (...args: unknown[]) => void }
}

/** Query parameters GA needs to tell where visitors came from; every other one is dropped. */
const KEPT = /^(utm_[a-z]+|gclid)$/;

/** The address GA is given: token replaced, query cut to campaign tags, no hash. */
export function gaPageLocation(href: string): string {
    const url = new URL(href);
    const kept = [...url.searchParams].filter(([k]) => KEPT.test(k));
    const query = kept.length ? `?${new URLSearchParams(kept).toString()}` : '';
    return `${url.origin}${scrubUrl(url.pathname)}${query}`;
}

/** Sends one page view for `href`; does nothing when GA is not on the page. */
export function trackPageView(href: string, title: string) {
    const gtag = typeof window === 'undefined' ? undefined : window.gtag;
    if (!gtag) return;
    const page_location = gaPageLocation(href);
    const page_path = new URL(page_location).pathname;
    // Set as well, so GA's own events (scrolls, clicks) carry the scrubbed address too.
    gtag('set', { page_location, page_path });
    gtag('event', 'page_view', { page_location, page_path, page_title: title });
}

/** One page view per page the rider opens. Renders nothing. */
export function PageViews() {
    const { pathname, search } = useLocation();
    useEffect(() => {
        // After PageTitle has set the title (its effect runs first: it comes first in App).
        trackPageView(window.location.href, document.title);
    }, [pathname, search]);
    return null;
}
