/** Links between the admin pages, kept in the chosen year. */
export const inYear = (link: string, year: number | undefined): string => (year ? `${link}${link.includes('?') ? '&' : '?'}year=${year}` : link);

type Values = Record<string, string>;
/** An admin page with its filters on, in the chosen year. */
export type LinkTo = (page: string, filters?: Values) => string;
export const linksIn = (year: number | undefined): LinkTo => (page, filters = {}) => `/admin/${page}?${new URLSearchParams({ ...filters, ...(year ? { year: String(year) } : {}) })}`;

/** A page with its list searched for one thing. */
export const searchLink = (page: string, search: string, year: number | undefined): string => inYear(`/admin/${page}?search=${encodeURIComponent(search)}`, year);
