/** Links between the admin pages, kept in the chosen year. */
export const inYear = (link: string, year: number | undefined): string => (year ? `${link}${link.includes('?') ? '&' : '?'}year=${year}` : link);

/** A page with its list searched for one thing. */
export const searchLink = (page: string, search: string, year: number | undefined): string => inYear(`/admin/${page}?search=${encodeURIComponent(search)}`, year);
