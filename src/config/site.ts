/** The website's public address (.org, confirmed by Evans on 28 Dec 2026; the .com name does not exist). Canonical and shared links use it. */
const PUBLIC_URL = 'https://airbornefraternity.org/ride-with-the-warriors';

/** The public address of a page: "/" is the home page, "/faqs" → ".../ride-with-the-warriors/faqs". */
export const publicUrl = (path: string) => `${PUBLIC_URL}${path === '/' ? '/' : path}`;
