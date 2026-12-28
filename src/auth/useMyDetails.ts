import { useEffect, useState } from 'react';
import { useAuth, type Account } from '../context/AuthContext';
import { meApi } from '../publicApi';

export interface MyDetails {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
    idNumber: string;
    gender: string;
}

type Known = Partial<Record<keyof MyDetails, string | null>>;

const same = (a?: string | null, b?: string | null) => (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();

/** The first of the sources that has each detail. */
function merge(...sources: (Known | null | undefined)[]): MyDetails {
    const pick = (k: keyof MyDetails) => sources.map(s => s?.[k]).find(Boolean) ?? '';
    return { firstName: pick('firstName'), lastName: pick('lastName'), email: pick('email'), phoneNumber: pick('phoneNumber'), idNumber: pick('idNumber'), gender: pick('gender') };
}

const complete = (d: MyDetails) => Object.values(d).every(Boolean);

/**
 * The account has a name and the email or phone used to log in. The rest comes from its own saved
 * rider, else from its last raffle ticket.
 */
async function detailsOf(account: Account, apiFetch: (path: string) => Promise<Response>): Promise<MyDetails> {
    const base: Known = { firstName: account.firstName, lastName: account.lastName, email: account.email, phoneNumber: account.phone };
    const { riders } = await meApi.savedRiders().catch(() => ({ riders: [] }));
    const own = riders.find(r => r.isOwnAccount && !r.archived);
    // A military rider's number may be a service number, so it is not offered as an ID.
    const rider: Known | null = own ? { email: own.email, phoneNumber: own.phoneNumber, gender: own.gender, idNumber: own.isMilitary ? null : own.idNumber } : null;
    const known = merge(base, rider);
    if (complete(known)) return known;

    const history = await apiFetch('/me/history').then(r => (r.ok ? r.json() : null)).catch(() => null) as { raffleTickets?: { id: string }[] } | null;
    const last = history?.raffleTickets?.at(-1);
    if (!last) return known;
    const ticket = await apiFetch(`/raffle/${encodeURIComponent(last.id)}`).then(async r => (r.ok ? (await r.json()).ticket : null)).catch(() => null) as Known | null;
    // A ticket bought in someone else's name says nothing about the account holder.
    return ticket && same(ticket.firstName, account.firstName) && same(ticket.lastName, account.lastName) ? merge(known, ticket) : known;
}

/** What the server already knows about the logged-in person; null while it loads, and when logged out. */
export function useMyDetails(): MyDetails | null {
    const { account, apiFetch } = useAuth();
    const [details, setDetails] = useState<MyDetails | null>(null);
    useEffect(() => {
        if (!account) return;
        let live = true;
        void detailsOf(account, apiFetch).then(d => { if (live) setDetails(d); });
        return () => { live = false; };
    }, [account, apiFetch]);
    return account ? details : null;
}
