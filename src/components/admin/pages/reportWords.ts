/** Words for a rider's "I paid, but got no confirmation", as an admin sees it. */
import type { PaymentReport } from '../../../adminTypes';
import { cap } from '../ui/format';

const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** Tickets and donations become paid by any amount. */
export const anyAmount = (r: PaymentReport): boolean => r.purpose === 'RAFFLE' || r.purpose === 'DONATION';

export const senderName = (r: PaymentReport): string => cap(r.sentBy.name) || 'Someone with the payment link';

/** What they say they paid for: "Ride entry, Rift Riders, 3 riders". Names the rider when it is someone else. */
export function reportedFor(r: PaymentReport): string {
    const other = r.forName && r.forName.toLowerCase() !== r.sentBy.name?.toLowerCase() ? cap(r.forName) : null;
    const words = {
        REGISTRATION: r.riderShare ? ['One rider of a team', r.teamName, other] : ['Ride entry', r.teamName ?? other, r.count > 1 && many(r.count, 'rider')],
        RAFFLE: [r.count ? many(r.count, 'raffle ticket') : 'Raffle tickets'],
        DONATION: ['Donation'],
        BIKE_HIRE: ['Hire bike', other],
    }[r.purpose];
    return words.filter(Boolean).join(', ');
}

/** What stops or changes an approval; null when nothing does. */
export function reportWarning(r: PaymentReport): string | null {
    if (!r.canApprove) return 'This was cancelled or removed since, so it cannot be approved. Reject the report, and say what happens with the money.';
    if (r.codeOnPayment) return 'This code is already on another payment. One code pays only once.';
    return null;
}
