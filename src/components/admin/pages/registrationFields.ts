import type { AdminRaffleTicket, AdminRegistration } from '../../../adminTypes';
import { circuitTitle } from '../circuits';
import type { DrawerField } from '../ui/DetailDrawer';
import { cap, formatDate } from '../ui/format';

/** What a rider's detail shows, in blocks: the ride, how to reach them, their service. */
export function registrationGroups(r: AdminRegistration): DrawerField[][] {
    return [
        [
            { label: 'Circuit', val: cap(circuitTitle(r.circuitId)) },
            { label: 'Category', val: r.category || 'Rider' },
            { label: 'Entry', val: r.teamName ? `${cap(r.type)}, ${r.teamName}` : cap(r.type) },
            { label: 'Kit size', val: r.tshirtSize || 'Not given' },
        ],
        [
            { label: 'Phone', val: r.phoneNumber || 'Not given' },
            { label: 'Email', val: r.email || 'Not given' },
            { label: 'Emergency contact', val: r.emergencyContactName || 'Not given' },
            { label: 'Emergency phone', val: r.emergencyPhone || 'Not given' },
        ],
        ...(r.isMilitary ? [[
            { label: 'Service', val: r.service || 'Not given' },
            { label: 'Rank', val: r.rank || 'Not given' },
            { label: 'Service number', val: r.serviceNumber || 'Not given' },
            { label: 'Unit', val: r.unit || 'Not given' },
        ]] : []),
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
