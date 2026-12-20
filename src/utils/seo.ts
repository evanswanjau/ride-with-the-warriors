/**
 * What PageTitle needs to know about an address: whether the site has a page there (App.tsx).
 * seo.test.ts checks this list against the routes, so a new route must be added here too.
 */
import { matchPath } from 'react-router-dom';

/** Every top-level route path in App.tsx, as written there ("/account" covers its screens). */
export const ROUTE_PATHS = [
    '/', '/military', '/about', '/circuits', '/contact', '/gallery', '/faqs', '/donate', '/feedback', '/results',
    '/2026', '/raffle-winners', '/login', '/account/*', '/register/notify', '/register/*', '/military/register/*',
    '/join/:token', '/payment/:regId', '/success/:regId', '/pay/:token', '/search', '/profile/:id', '/raffle',
    '/raffle/step/*', '/raffle/payment/:id', '/raffle/success/:id', '/raffle/profile/*', '/terms-and-conditions',
    '/privacy-policy', '/admin/*', '/__kit',
];

/** False for an address the site has no page for: it shows Page Not Found. */
export const isKnownPath = (path: string) => ROUTE_PATHS.some(p => matchPath(p, path) !== null);
