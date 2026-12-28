import type { RegistrationHistory } from '../../../adminTypes';
import { formatDay, kes, statusWord } from '../ui/format';

export interface ChangeLine {
    id: string;
    /** "Kit size changed from L to XXL"; one per field. */
    what: string[];
    reason: string | null;
    by: string;
    at: string;
    /** The rider it was done to. */
    riderId: string | null;
}

const FIELDS: Record<string, string> = {
    firstName: 'First name', lastName: 'Last name', email: 'Email', phoneNumber: 'Phone', dob: 'Date of birth', gender: 'Gender',
    tshirtSize: 'Kit size', emergencyContactName: 'Emergency contact', emergencyPhone: 'Emergency phone',
    category: 'Category', bibNumber: 'Bib',
};
const STATUS_ROUTE = 'PATCH /api/v1/admin/registrations/:id';

type Details = Record<string, unknown>;
const text = (v: unknown) => (typeof v === 'string' && v ? v : null);

function changed(label: string, from: unknown, to: unknown): string {
    const [a, b] = [text(from), text(to)];
    if (!a) return b ? `${label} set to ${b}` : `${label} changed`;
    return b ? `${label} changed from ${a} to ${b}` : `${label} removed, it was ${a}`;
}

function describe(action: string, d: Details): string[] | null {
    switch (action) {
        case 'registration:edit-details': {
            const changes = Object.entries((d.changes ?? {}) as Record<string, { from?: unknown; to?: unknown }>);
            const show = (key: string, v: unknown) => (key === 'dob' && text(v) ? formatDay(text(v)!) : v);
            return changes.length ? changes.map(([key, c]) => changed(FIELDS[key] ?? key, show(key, c?.from), show(key, c?.to))) : ['Details edited'];
        }
        case 'registration:change-id-number': return [changed('ID number', d.from, d.to)];
        case 'registration:change-status': {
            const word = (v: unknown) => (text(v) ? statusWord(text(v)!) : null);
            return [changed('Status', word(d.from), word(d.to))];
        }
        case STATUS_ROUTE: return [changed('Status', null, text(d.status) ? statusWord(text(d.status)!) : null)];
        case 'registration:move': return [text(d.toTeam) ? changed('Team', d.fromTeam, d.toTeam) : 'Moved to another entry'];
        case 'registration:cancel': return [Number(d.cancelled) > 1 ? `Entry cancelled, ${d.cancelled} riders` : 'Entry cancelled'];
        case 'registration:cancel-rider': return [d.removed ? 'Rider taken off the entry' : 'Rider cancelled'];
        case 'registration:pay-share': return [`Share of ${kes(Number(d.amountKes) || 0)} paid in cash`];
        // Refund notes have their own list; the other rows repeat these.
        default: return null;
    }
}

/** The audit log in plain words, newest first: what was changed from and to, why, by whom and when. */
export function changeLines(audit: RegistrationHistory['audit']): ChangeLine[] {
    // Every request is also logged as it came in; for a status change that row only counts when it is the only one (older changes).
    const told = audit.filter(a => a.action === 'registration:change-status');
    const repeated = (a: (typeof audit)[number]) => a.action === STATUS_ROUTE
        && told.some(t => t.entityId === a.entityId && Math.abs(Date.parse(t.createdAt) - Date.parse(a.createdAt)) < 10_000);
    return audit.filter(a => !repeated(a)).flatMap(a => {
        const details = (a.details ?? {}) as Details;
        const what = describe(a.action, details);
        return what ? [{ id: a.id, what, reason: text(details.reason), by: a.adminEmail, at: a.createdAt, riderId: a.entityId }] : [];
    });
}

/** What cancelling one rider of a team or family does. An unpaid entry may still be being filled in: the server only takes the rider off it then. */
export function cancelRiderWords(name: string, status: string, others: number): string {
    const keep = others === 1 ? 'The other rider keeps their place.' : `The other ${others} riders keep their places.`;
    if (status === 'UNPAID') return `${keep} If this entry is still being filled in, ${name} is only taken off it and gets no message. If not, we tell ${name} by SMS and email.`;
    return `${name} loses their place. ${keep} We tell ${name} by SMS and email. Money ${name} paid alone is not sent back by this: it waits in Payments, under To sort out.`;
}
