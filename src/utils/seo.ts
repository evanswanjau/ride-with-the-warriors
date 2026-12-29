/**
 * The head tags of each page: title, description, link preview, canonical and robots.
 * index.html holds one set for the home page (what link previews read, as they run no
 * script); PageTitle updates that same set in place on every page, so there is only ever one.
 */
import { matchPath } from 'react-router-dom';
import { publicUrl } from '../config/site';
import { registerTitle } from './registerTitle';

/**
 * Every top-level route path in App.tsx, as written there ("/account" covers its screens).
 * seo.test.ts checks this list against the routes, so a new route must be added here too.
 */
export const ROUTE_PATHS = [
    '/', '/military', '/about', '/circuits', '/contact', '/gallery', '/faqs', '/donate', '/feedback', '/results',
    '/2026', '/raffle-winners', '/login', '/account/*', '/register/notify', '/register/*', '/military/register/*',
    '/join/:token', '/payment/:regId', '/success/:regId', '/pay/:token', '/search', '/profile/:id', '/raffle',
    '/raffle/step/*', '/raffle/payment/:id', '/raffle/success/:id', '/raffle/profile/*', '/terms-and-conditions',
    '/privacy-policy', '/unsubscribe/:id', '/admin/*', '/__kit',
];

/** False for an address the site has no page for: it shows Page Not Found. */
export const isKnownPath = (path: string) => ROUTE_PATHS.some(p => matchPath(p, path) !== null);

/** Private pages (a rider's account, payments, invite, pay and unsubscribe links, admin): kept out of search. */
const PRIVATE = ['/account', '/payment', '/pay', '/join', '/success', '/admin', '/military', '/raffle/payment', '/raffle/success', '/unsubscribe'];

export const isPrivatePath = (path: string) => PRIVATE.some(p => path === p || path.startsWith(`${p}/`));

/** The link preview picture: the home hero (photo 028), cut to 1200x630 for WhatsApp, Facebook and X. */
export const OG_IMAGE = {
    url: 'https://res.cloudinary.com/dqyqot79w/image/upload/c_crop,x_0.15,y_0.02,w_0.84,h_0.96/c_fill,g_auto,w_1200,h_630/f_jpg,q_auto/rwtw/2026/race-day/rwtw-2026-028',
    width: 1200,
    height: 630,
    alt: 'A finisher in a helmet and sunglasses laughing, her medal around her neck',
};

export const DEFAULT_DESCRIPTION = "A cycling event uniting civilians and soldiers, riding for soldiers' mental health.";

export interface PageMeta {
    title: string;
    description: string;
    /** Null on a page that does not exist, and on a private page. */
    canonical: string | null;
    noindex: boolean;
    siteName: string;
}

/** `name`: "Ride With The Warriors <year>" once the current event is known. */
const metaFor = (name: string): Record<string, { title: string, description: string }> => ({
    '/': { title: name, description: `Join ${name}, a premier multi-national cycling event. Experience the Blitz, Recon, Corporate Challenge, and Family Fun circuits.` },
    '/about': { title: 'About Us', description: 'The story of Ride With The Warriors, the KDF Airborne Fraternity cycling event for soldiers\' mental health.' },
    '/circuits': { title: 'Circuits', description: `The four routes of ${name}: 120, 60, 30 and 5 km, with start times and fees.` },
    '/contact': { title: 'Contact Us', description: 'Get in touch with the Ride With The Warriors support team for any inquiries or assistance.' },
    '/gallery': { title: 'Photos', description: 'Photos from past Ride With The Warriors events, by year and album.' },
    '/results': { title: 'Race Results', description: `Rider and team results of ${name}.` },
    '/raffle-winners': { title: 'Raffle Winners', description: `The raffle winners of ${name}.` },
    '/faqs': { title: 'Frequently Asked Questions', description: `Find answers to common questions about ${name} registration, routes, and more.` },
    '/feedback': { title: 'Event Feedback', description: 'Tell us how Ride With The Warriors went for you, and help us make the next ride better.' },
    '/terms-and-conditions': { title: 'Terms & Conditions', description: `Review the terms and conditions for participating in ${name}.` },
    '/privacy-policy': { title: 'Privacy Policy', description: 'Read our privacy policy and understand how we protect your personal data.' },
    '/donate': { title: 'Donate', description: `Give to ${name} by M-Pesa. Your gift supports soldiers' mental health.` },
    '/login': { title: 'Log in', description: `Log in to your ${name} rider account with a one-time code.` },
    '/admin': { title: 'Admin Dashboard', description: 'Ride With The Warriors Admin Dashboard.' },
});

const ADMIN_VIEWS: Record<string, string> = {
    overview: 'Overview', analytics: 'Analytics', registrations: 'Registrations', bibs: 'Bibs',
    payments: 'Payments', raffle: 'Raffle', feedback: 'Feedback', pricing: 'Pricing',
};

/** Title and description by path: exact pages first, then the pages with an id or step in them. */
function titleOf(path: string, name: string): { title: string; description: string } {
    const exact = metaFor(name)[path];
    if (exact) return exact;
    const register = registerTitle(path);
    if (register) return { title: register, description: `Register for ${name}.` };
    const prefixed: [string, string, string?][] = [
        ['/raffle/step/', 'Raffle', `Raffle tickets for ${name}.`],
        ['/payment/', 'Payment'],
        ['/success/', 'Registration Successful'],
        ['/raffle/payment/', 'Raffle Payment'],
        ['/raffle/success/', 'Raffle Success'],
        ['/unsubscribe/', 'Unsubscribe'],
        ['/military', 'Register', `Register for ${name}.`],
    ];
    for (const [start, title, description = DEFAULT_DESCRIPTION] of prefixed) {
        if (path.startsWith(start)) return { title, description };
    }
    if (path.startsWith('/admin')) {
        return { title: ADMIN_VIEWS[path.split('/')[2] || 'overview'] ?? 'Dashboard', description: 'Restricted access admin portal.' };
    }
    return { title: name, description: DEFAULT_DESCRIPTION };
}

export function pageMeta(path: string, year: number | null): PageMeta {
    const siteName = year ? `Ride With The Warriors ${year}` : 'Ride With The Warriors';
    if (!isKnownPath(path)) return { title: 'Page Not Found', description: DEFAULT_DESCRIPTION, canonical: null, noindex: true, siteName };
    // A private page gets no canonical: its address may hold a pay, join or unsubscribe token.
    const noindex = isPrivatePath(path);
    return { ...titleOf(path, siteName), canonical: noindex ? null : publicUrl(path), noindex, siteName };
}
