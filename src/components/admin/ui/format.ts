/** Display helpers shared by the admin pages. */
export const formatDate = (d: string | null | undefined): string => {
    if (!d) return 'N/A';
    const date = new Date(d);
    return Number.isNaN(date.getTime()) ? 'N/A' : date.toLocaleString();
};

/** "JANE doe" -> "Jane Doe" */
export const cap = (s: string | null | undefined): string =>
    s ? s.toLowerCase().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : '';

export const kes = (n: number | null | undefined): string => `KES ${(n ?? 0).toLocaleString()}`;

/** Row number on a paged list, counting from 1. */
export const rowNumber = (page: number, limit: number, index: number): number => (page - 1) * limit + index + 1;

/** "PAID" -> "Paid" */
export const statusLabel = (status: string): string => status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();

/** Plain words where the stored status is not one a person would use. */
const WORDS: Record<string, string> = {
    UNPAID: 'Not paid', COMPLEMENTARY: 'Free entry', FAILED: 'Did not go through', EXPIRED: 'No answer', FLAGGED: 'Does not match',
};
export const statusWord = (status: string): string => WORDS[status] ?? statusLabel(status);

/** Dates on the Overview, Registrations and Analytics are Kenyan, like the public site. */
const KENYA = 'Africa/Nairobi';
const kenyaDay = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: KENYA });
const timeOf = (d: Date) => d.toLocaleTimeString('en-US', { timeZone: KENYA, hour: 'numeric', minute: '2-digit' });

/** "27 Dec"; with the year when it is not this year's. */
export const shortDay = (d: string | Date): string => {
    const date = new Date(d);
    if (Number.isNaN(date.getTime())) return '';
    const thisYear = kenyaDay(date).slice(0, 4) === kenyaDay(new Date()).slice(0, 4);
    return date.toLocaleDateString('en-GB', { timeZone: KENYA, day: 'numeric', month: 'short', ...(thisYear ? {} : { year: 'numeric' }) });
};

/** A plain date, "1980-10-30" -> "30 October 1980" */
export const formatDay = (d: string): string => {
    const date = new Date(`${d.slice(0, 10)}T12:00:00Z`);
    return Number.isNaN(date.getTime()) ? d : date.toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
};

/** "27 Dec, 8:51 PM" */
export const dayTime = (d: string | null | undefined): string => {
    const date = new Date(d ?? '');
    return Number.isNaN(date.getTime()) ? '' : `${shortDay(date)}, ${timeOf(date)}`;
};

/** Today: "8:51 PM"; any other day: "26 Dec". */
export const timeOrDay = (d: string): string => {
    const date = new Date(d);
    return kenyaDay(date) === kenyaDay(new Date()) ? timeOf(date) : shortDay(date);
};

/** "Sunday 9 May 2027, 133 days to go" */
export function rideDay(date: string): string {
    const long = new Date(date).toLocaleDateString('en-GB', { timeZone: KENYA, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');
    const days = Math.round((Date.parse(date.slice(0, 10)) - Date.parse(kenyaDay(new Date()))) / 86_400_000);
    if (days === 0) return `${long}, today`;
    return days < 0 ? long : `${long}, ${days} ${days === 1 ? 'day' : 'days'} to go`;
}

/** "BLITZ CIRCUIT" -> "Blitz" */
export const circuitShort = (title: string | null | undefined): string => cap((title ?? '').split(' ')[0]);

/** Colour for registration and raffle statuses. */
export function statusColor(status: string): string {
    if (status === 'PAID' || status === 'CONFIRMED' || status === 'COMPLEMENTARY') return 'var(--ad-pl)';
    if (status === 'CANCELLED') return 'var(--ad-red)';
    return 'var(--ad-accent)';
}
