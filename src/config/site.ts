/** The website's public address (decided by Evans, Dec 2026). Canonical and shared links use it. */
const PUBLIC_URL = 'https://airbornefraternity.com/ride-with-the-warriors';

/** The public address of a page: "/" is the home page, "/faqs" → ".../ride-with-the-warriors/faqs". */
export const publicUrl = (path: string) => `${PUBLIC_URL}${path === '/' ? '/' : path}`;

/** The live site's address without "www.": the public one, and the .org one it runs on today (28 Dec 2026). */
const LIVE_HOSTS = [new URL(PUBLIC_URL).hostname, 'airbornefraternity.org'];

/** False on a laptop, the practice site and previews. "www." shows the same site, so it is live too. */
export const isLiveHost = (hostname: string) => LIVE_HOSTS.includes(hostname.replace(/^www\./, ''));

/** A path without the folder the live site is in: "/ride-with-the-warriors/faqs" and "/faqs" → "/faqs". */
export const pathInSite = (pathname: string) => {
    const folder = new URL(PUBLIC_URL).pathname;
    const inFolder = pathname.toLowerCase() === folder || pathname.toLowerCase().startsWith(`${folder}/`);
    return (inFolder ? pathname.slice(folder.length) : pathname) || '/';
};
