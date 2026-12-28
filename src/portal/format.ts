import type { Entry, Rider } from './types';

const PAID = ['PAID', 'CONFIRMED', 'COMPLEMENTARY'];
export const isPaid = (status: string) => PAID.includes(status);

/** A rider's status: their own once cancelled or in a team paying rider by rider, else the entry's. */
export const riderStatus = (e: Pick<Entry, 'status' | 'splitStartedAt'>, r: Pick<Rider, 'status'>) =>
    (e.splitStartedAt || r.status === 'CANCELLED' ? r.status : e.status);

/** The riders still on the entry. One who was cancelled stays in the history with their old bib, which is no longer theirs. */
export const liveRiders = (e: Pick<Entry, 'riders'>) => e.riders.filter(r => r.status !== 'CANCELLED');

/** The entry's status as this account sees it: cancelled when every rider it shows is (a member taken off a team). */
export const entryStatus = (e: Pick<Entry, 'status' | 'riders'>) => (e.riders.length > 0 && liveRiders(e).length === 0 ? 'CANCELLED' : e.status);

export const fmtKes = (n: number) => `KES ${n.toLocaleString('en-KE')}`;

export const fmtDate = (s: string) =>
    new Date(s).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' });

/** "1984-07-19" or an ISO timestamp → "19 Jul 1984", without timezone drift. */
export function fmtDob(s: string | null | undefined): string {
    if (!s) return 'Not set';
    const [y, m, d] = s.slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) return 'Not set';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${d} ${months[m - 1]} ${y}`;
}

export const dobInput = (s: string | null | undefined) => (s ? s.slice(0, 10) : '');

/** ?year=2026 as a number; null when absent or not a plausible year. */
export function yearFromParam(v: string | null): number | null {
    const n = Number(v);
    return Number.isInteger(n) && n >= 2000 && n <= 2100 ? n : null;
}

export const circuitName = (c: string) => c.charAt(0).toUpperCase() + c.slice(1);

export const fullName = (r: Pick<Rider, 'firstName' | 'lastName'>) => `${r.firstName} ${r.lastName}`.trim();

export const initials = (r: Pick<Rider, 'firstName' | 'lastName'>) =>
    `${r.firstName.charAt(0)}${r.lastName.charAt(0)}`.toUpperCase();

export function entryTitle(e: Entry): string {
    if (e.type === 'team') return e.teamName || 'Team entry';
    if (e.type === 'family') return e.circuitId === 'family' ? 'Family ride' : `${circuitName(e.circuitId)} · Family`;
    return `${circuitName(e.circuitId)} circuit`;
}

export function entrySubtitle(e: Entry): string {
    const n = liveRiders(e).length || e.riders.length;
    const parts = [
        e.type === 'team' ? `${circuitName(e.circuitId)} circuit · Team` : e.type === 'family' ? 'Family' : 'Individual',
        `${n} ${n === 1 ? 'rider' : 'riders'}`,
    ];
    if (e.role === 'participant') parts.push('registered by someone else');
    return parts.join(' · ');
}

export type StatusKind = 'paid' | 'unpaid' | 'other';

export function statusKind(status: string): StatusKind {
    if (isPaid(status)) return 'paid';
    if (status === 'UNPAID' || status === 'PENDING') return 'unpaid';
    return 'other';
}

export function statusLabel(status: string): string {
    switch (status) {
        case 'PAID':
        case 'CONFIRMED':
            return 'Paid';
        case 'COMPLEMENTARY':
            return 'Complimentary';
        case 'UNPAID':
            return 'Awaiting payment';
        case 'PENDING':
            return 'Pending';
        case 'CANCELLED':
            return 'Cancelled';
        default:
            return status.charAt(0) + status.slice(1).toLowerCase();
    }
}

/** What the check-in desk scans. Kept short so the QR stays easy to read on a cracked screen. */
export const checkInPayload = (year: number, rider: Rider) => `RWTW:${year}:${rider.bibNumber}:${rider.id}`;
export const rafflePayload = (ticketNumber: string) => `RWTW-RAFFLE:${ticketNumber}`;
