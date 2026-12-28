import type { AdminRaffleTicket, AdminRegistration, EntryDetail } from '../../../adminTypes';
import { useState } from 'react';
import { adminApi } from '../api/adminApi';
import { useLoad } from '../hooks/useLoad';
import { dayTime, kes } from '../ui/format';
import { paysFor, sameOrder } from './moneyProblems';
import RecordPaymentWindow from './RecordPaymentWindow';
import { fullName } from './registrationFields';

interface Done {
    onClose: () => void;
    onDone: (message: string) => void;
}

/** A payment for a rider's entry; in a team where each pays their own, for this rider's share. The server says how much. */
export function RecordEntryPayment({ reg, entry, ...rest }: Done & { reg: AdminRegistration; entry: EntryDetail }) {
    return (
        <RecordPaymentWindow name={fullName(reg)} what={paysFor(entry)} item={{ registrationId: reg.id }} due={entry.due?.amountKes}
            unknown="What is still to be paid is not known. An amount that does not fit is saved and waits for a decision in Payments, under To sort out." {...rest} />
    );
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
