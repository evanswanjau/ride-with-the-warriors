/**
 * Google Analytics: public pages of the live site only, without private data.
 *
 * - Not counted: any other address (a laptop, the practice site, previews) and every /admin page.
 *   There Google's script is not fetched, and Google's own events (scrolls, clicks) are off.
 * - If the live address changes, counting stops until config/site.ts has the new one.
 * - gtag.js is fetched on the first interaction or 5 s after load, whichever comes first, so it
 *   stays off the critical path.
 * - Automatic page views are off: PageViews (App.tsx) sends one per page, also on in-app navigation.
 * - The /join/<token>, /pay/<token> and /unsubscribe/<id> links are keys, so their token never leaves the
 *   browser (as in sentryScrub.ts); of the query only campaign tags stay.
 */
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { isLiveHost, pathInSite } from './config/site';
import { scrubUrl } from './sentryScrub';

declare global {
    interface Window { gtag?: (...args: unknown[]) => void; dataLayer?: unknown[] }
}

const GA_ID = 'G-HY5HLFK1QL';

/** True for a page Google Analytics counts. The router ignores upper case in /admin, so this does too. */
export function isCounted(href: string): boolean {
    const { hostname, pathname } = new URL(href);
    return isLiveHost(hostname) && !/^\/+admin(\/|$)/i.test(pathInSite(pathname));
}

/** Fetches gtag.js if the page is counted. Asked for on an admin page, it waits for the next counted one. */
let fetchScript = () => {};
let configured = false;

/** Gets Google Analytics ready on the live site. Called once, before the app is shown (main.tsx). */
export function startAnalytics() {
    if (!isLiveHost(window.location.hostname)) return;
    const layer: unknown[] = window.dataLayer = window.dataLayer ?? [];
    // gtag.js reads the `arguments` object itself; an array in its place is ignored.
    // eslint-disable-next-line prefer-rest-params
    window.gtag = function () { layer.push(arguments); };
    // Google's off switch, read by gtag.js before it sends anything. Worked out from the address each
    // time, so it is right the moment someone goes into or out of admin.
    Object.defineProperty(window, `ga-disable-${GA_ID}`, { configurable: true, get: () => !isCounted(window.location.href) });

    let wanted = false;
    let fetched = false;
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    const want = () => { wanted = true; fetchScript(); };
    fetchScript = () => {
        if (!wanted || fetched || !isCounted(window.location.href)) return;
        fetched = true;
        events.forEach(e => window.removeEventListener(e, want));
        const script = document.createElement('script');
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
        document.head.appendChild(script);
    };
    events.forEach(e => window.addEventListener(e, want, { passive: true }));
    const afterLoad = () => setTimeout(want, 5000);
    if (document.readyState === 'complete') afterLoad();
    else window.addEventListener('load', afterLoad, { once: true });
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

/** Sends one page view for `href`; does nothing when GA is not on the page or the page is not counted. */
export function trackPageView(href: string, title: string) {
    const gtag = typeof window === 'undefined' ? undefined : window.gtag;
    if (!gtag || !isCounted(href)) return;
    const page_location = gaPageLocation(href);
    const page_path = new URL(page_location).pathname;
    if (!configured) {
        // At the first counted page, so GA never starts with an admin address.
        configured = true;
        gtag('js', new Date());
        gtag('config', GA_ID, { send_page_view: false, page_location: scrubUrl(href) });
    }
    // Set as well, so GA's own events (scrolls, clicks) carry the scrubbed address too.
    gtag('set', { page_location, page_path });
    gtag('event', 'page_view', { page_location, page_path, page_title: title });
    fetchScript();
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
