/** The website's public address (.org, confirmed by Evans on 28 Dec 2026; the .com name does not exist). Canonical and shared links use it. */
const PUBLIC_URL = 'https://airbornefraternity.org/ride-with-the-warriors';

/** The public address of a page: "/" is the home page, "/faqs" → ".../ride-with-the-warriors/faqs". */
export const publicUrl = (path: string) => `${PUBLIC_URL}${path === '/' ? '/' : path}`;

/** False on a laptop, the practice site and previews. "www." shows the same site, so it is live too. */
export const isLiveHost = (hostname: string) => hostname.replace(/^www\./, '') === new URL(PUBLIC_URL).hostname;

/** A path without the folder the live site is in: "/ride-with-the-warriors/faqs" and "/faqs" → "/faqs". */
export const pathInSite = (pathname: string) => {
    const folder = new URL(PUBLIC_URL).pathname;
    const inFolder = pathname.toLowerCase() === folder || pathname.toLowerCase().startsWith(`${folder}/`);
    return (inFolder ? pathname.slice(folder.length) : pathname) || '/';
};
