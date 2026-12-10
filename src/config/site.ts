/** The website's public address (decided by Evans, Dec 2026). Canonical and shared links use it. */
export const PUBLIC_URL = 'https://airbornefraternity.com/ride-with-the-warriors';

/** The public address of a page: "/" is the home page, "/faqs" → ".../ride-with-the-warriors/faqs". */
export const publicUrl = (path: string) => `${PUBLIC_URL}${path === '/' ? '/' : path}`;
