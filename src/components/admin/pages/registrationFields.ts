import type { AdminRaffleTicket, AdminRegistration, EntryRider, RiderDetail } from '../../../adminTypes';
import { circuitTitle } from '../circuits';
import type { DrawerField } from '../ui/DetailDrawer';
import { cap, formatDate, formatDay, kes, statusWord } from '../ui/format';

/** The captain or parent carries the entry's price; the others show why theirs is empty. */
export function amountOf(r: AdminRegistration): string {
    if (r.status === 'COMPLEMENTARY') return 'Free';
    if (!r.totalAmount && r.type === 'team') return 'In team price';
    if (!r.totalAmount && r.type === 'family') return 'In family price';
    return kes(r.totalAmount);
}

type Named = { firstName: string; lastName: string };
export const fullName = (r: Named): string => cap(`${r.firstName} ${r.lastName}`.trim());

/** "Captain" in a team, "Parent" or "Cubs" in a family. */
export const roleInEntry = (r: EntryRider): string => (r.isCaptain ? 'Captain' : ['Parent', 'Cubs', 'Champs'].includes(r.category ?? '') ? r.category! : '');

interface Fact {
    label: string;
    val: string;
    /** The page where it is handled. */
    to?: string;
    /** Calls or writes to them. */
    href?: string;
}

const BIKE: Record<string, string> = { PENDING: 'Asked for, not paid', PAID: 'Paid, not collected', COLLECTED: 'Collected', RETURNED: 'Returned' };

function checkInWords(c: RiderDetail['checkIn']): string {
    const given = [c?.bibGivenAt && 'bib', c?.tshirtGivenAt && 'kit', c?.bikeGivenAt && 'bike'].filter(Boolean).join(', ');
    return given ? `${given.charAt(0).toUpperCase()}${given.slice(1)} given` : 'Nothing given yet';
}

/** What a rider's page shows: the ride, how to reach them, their service. Things handled on another page link there. */
export function riderFacts({ registration: r, payment, bikeHire, checkIn }: RiderDetail, yearSearch: string): { title: string; fields: Fact[] }[] {
    const page = (path: string, search: string) => `/admin/${path}${yearSearch}${yearSearch ? '&' : '?'}search=${encodeURIComponent(search)}`;
    const receipt = payment?.mpesaReceiptNumber;
    return [
        { title: 'Ride', fields: [
            { label: 'Circuit', val: cap(circuitTitle(r.circuitId)) },
            { label: 'Category', val: r.category || 'Rider' },
            { label: 'Entry', val: r.teamName ? `${cap(r.type)}, ${r.teamName}` : cap(r.type) },
            { label: 'Kit size', val: r.tshirtSize || 'Not given' },
            r.bibNumber ? { label: 'Bib', val: r.bibNumber, to: page('bibs', r.bibNumber) } : { label: 'Bib', val: 'Not given yet' },
            ...(r.bibNumber ? [{ label: 'Check-in', val: checkInWords(checkIn), to: page('checkin', r.bibNumber) }] : []),
            ...(bikeHire ? [{ label: 'Hire bike', val: BIKE[bikeHire.status] ?? cap(bikeHire.status), to: page('bike-hires', r.id) }] : []),
            ...(payment ? [{ label: 'Payment', val: `${kes(payment.amountKes)}, ${receipt ?? statusWord(payment.state ?? 'PENDING').toLowerCase()}`, to: receipt ? page('payments', receipt) : undefined }] : []),
            { label: 'Reference', val: r.id },
        ] },
        { title: 'Contact', fields: [
            { label: 'Phone', val: r.phoneNumber || 'Not given', href: r.phoneNumber ? `tel:${r.phoneNumber}` : undefined },
            { label: 'Email', val: r.email || 'Not given', href: r.email ? `mailto:${r.email}` : undefined },
            { label: 'ID number', val: r.idNumber || 'Not given' },
            { label: 'Date of birth', val: r.dob ? formatDay(r.dob) : 'Not given' },
            { label: 'Emergency contact', val: r.emergencyContactName || 'Not given' },
            { label: 'Emergency phone', val: r.emergencyPhone || 'Not given', href: r.emergencyPhone ? `tel:${r.emergencyPhone}` : undefined },
        ] },
        ...(r.isMilitary ? [{ title: 'Military service', fields: [
            { label: 'Service', val: r.service || 'Not given' },
            { label: 'Rank', val: r.rank || 'Not given' },
            { label: 'Service number', val: r.serviceNumber || 'Not given' },
            { label: 'Unit', val: r.unit || 'Not given' },
        ] }] : []),
    ];
}

/** What the raffle ticket detail drawer shows. */
export function raffleTicketFields(t: AdminRaffleTicket): DrawerField[] {
    return [
        { label: 'Ticket No.', val: t.ticketNumber || 'Assigned after payment', mono: true },
        { label: 'Name', val: `${cap(t.firstName)} ${cap(t.lastName)}` },
        { label: 'Email', val: t.email || '—' },
        { label: 'Phone', val: t.phoneNumber || '—' },
        { label: 'ID Number', val: t.idNumber || '—' },
        { label: 'Gender', val: t.gender || '—' },
        { label: 'Status', val: t.status },
        { label: 'Created At', val: formatDate(t.createdAt) },
    ];
}
