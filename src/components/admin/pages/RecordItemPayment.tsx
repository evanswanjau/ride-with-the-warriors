import type { AdminRaffleTicket, AdminRegistration, EntryDetail } from '../../../adminTypes';
import { useState } from 'react';
import { adminApi } from '../api/adminApi';
import { useLoad } from '../hooks/useLoad';
import { dayTime, kes } from '../ui/format';
import { entryDue, sameOrder } from './moneyProblems';
import RecordPaymentWindow from './RecordPaymentWindow';
import { fullName } from './registrationFields';

interface Done {
    onClose: () => void;
    onDone: (message: string) => void;
}

/** A payment for a rider's entry; in a team where each pays their own, the server takes it for this rider's share. */
export function RecordEntryPayment({ reg, entry, ...rest }: Done & { reg: AdminRegistration; entry: EntryDetail }) {
    const going = entry.riders.filter(r => r.status !== 'CANCELLED');
    // Each rider's amount and bike are on their own page only.
    const loaded = useLoad(async () => Promise.all(going.map(async ({ id, status }) => {
        const { registration, bikeHire } = await adminApi.registrations.one(id);
        return { status, amount: registration.totalAmount, bikeUnpaid: bikeHire?.status === 'PENDING' };
    })), entry.id ?? reg.id, 'Could not load the amounts');
    const due = loaded.data ? entryDue(entry.type, loaded.data) : undefined;
    const team = entry.type === 'team';
    const what = team ? `team ${entry.teamName ?? ''}`.trim() : going.length === 1 ? 'ride entry' : `the whole ${entry.type === 'individual' ? 'entry' : entry.type}, ${going.length} riders`;
    const unknown = [
        team && `If each rider of this team pays their own share, this pays for ${fullName(reg)} only. Otherwise it pays for the whole team.`,
        loaded.data?.some(r => r.bikeUnpaid) && 'The hire bike is part of the price.',
        loaded.error && 'The price could not be loaded.',
        'An amount that does not fit is saved and waits for a decision in Payments, under To sort out.',
    ].filter(Boolean).join(' ');
    return <RecordPaymentWindow name={fullName(reg)} what={what} item={{ registrationId: reg.id }} due={due} unknown={loaded.loading ? undefined : unknown} {...rest} />;
}

/** A payment for raffle tickets: the one opened, with the buyer's other unpaid tickets to tick. */
export function RecordTicketPayment({ ticket, year, ...rest }: Done & { ticket: AdminRaffleTicket; year: number | undefined }) {
    const query = { year, status: 'UNPAID', search: ticket.phoneNumber || ticket.id, limit: 50 };
    const loaded = useLoad(() => adminApi.raffle.list(query), ticket.id, 'Could not load the other tickets');
    const found = loaded.data?.tickets ?? [];
    const tickets = found.some(t => t.id === ticket.id) ? found : [ticket];
    /** Null until ticked by hand: then the tickets bought together. */
    const [ticked, setTicked] = useState<string[] | null>(null);
    const chosen = ticked ?? sameOrder(ticket, tickets);
    const paying = tickets.filter(t => t.id === ticket.id || chosen.includes(t.id));
    const due = paying.every(t => t.priceKes != null) ? paying.reduce((sum, t) => sum + (t.priceKes ?? 0), 0) : undefined;
    const toggle = (id: string) => setTicked(chosen.includes(id) ? chosen.filter(x => x !== id) : [...chosen, id]);
    return (
        <RecordPaymentWindow name={fullName(ticket)} what={paying.length === 1 ? 'raffle ticket' : `${paying.length} raffle tickets`} item={{ raffleTicketIds: paying.map(t => t.id) }} due={due} anyAmount {...rest}>
            {tickets.length > 1 && (
                <fieldset className="ui-field is-wide mn-tickets">
                    <legend>Tickets this pays for</legend>
                    {tickets.map(t => (
                        <label key={t.id}><input type="checkbox" checked={paying.includes(t)} disabled={t.id === ticket.id} onChange={() => toggle(t.id)} />Bought {dayTime(t.createdAt)}<span>{t.priceKes != null && kes(t.priceKes)}</span></label>
                    ))}
                </fieldset>
            )}
        </RecordPaymentWindow>
    );
}
