import type { AdminRaffleTicket, AdminRegistration } from '../../../adminTypes';
import { circuitTitle } from '../circuits';
import type { DrawerField } from '../ui/DetailDrawer';
import { cap, formatDate, kes } from '../ui/format';

/** The captain or parent carries the entry's price; the others show why theirs is empty. */
export function amountOf(r: AdminRegistration): string {
    if (r.status === 'COMPLEMENTARY') return 'Free';
    if (!r.totalAmount && r.type === 'team') return 'In team price';
    if (!r.totalAmount && r.type === 'family') return 'In family price';
    return kes(r.totalAmount);
}

/** What a rider's page shows: the ride, how to reach them, their service. */
export function registrationGroups(r: AdminRegistration): { title: string; fields: DrawerField[] }[] {
    return [
        { title: 'Ride', fields: [
            { label: 'Circuit', val: cap(circuitTitle(r.circuitId)) },
            { label: 'Category', val: r.category || 'Rider' },
            { label: 'Entry', val: r.teamName ? `${cap(r.type)}, ${r.teamName}` : cap(r.type) },
            { label: 'Kit size', val: r.tshirtSize || 'Not given' },
            { label: 'Bib', val: r.bibNumber || 'Not given yet' },
            { label: 'Reference', val: r.id },
        ] },
        { title: 'Contact', fields: [
            { label: 'Phone', val: r.phoneNumber || 'Not given' },
            { label: 'Email', val: r.email || 'Not given' },
            { label: 'Emergency contact', val: r.emergencyContactName || 'Not given' },
            { label: 'Emergency phone', val: r.emergencyPhone || 'Not given' },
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
