/** Words and sums for money that did not fit, or came in outside a prompt. */
import type { MoneyProblem, PaidFor } from '../../../adminTypes';
import { kes } from '../ui/format';

/** What a payment is for, in a sentence. */
export const THING: Record<PaidFor, string> = { registration: 'entry', raffle: 'raffle order', donation: 'donation', bike: 'bike hire' };

/** What an admin can say about money that could not do its job. */
export function problemChoices(problem: MoneyProblem | string, thing: string) {
    const short = problem === 'SHORT';
    return {
        ok: short ? 'Accept as paid in full' : 'Keep the money',
        okBody: short ? `The ${thing} becomes paid in full and the usual confirmation is sent.` : 'The money is kept and this is closed. Nothing else changes.',
        refundBody: `${short ? `The ${thing} stays unpaid. ` : ''}This is a record only: send the money back first.`,
        /** Part of the money was right, so only the rest goes back. */
        asksAmount: problem === 'EXTRA',
    };
}

interface Rider { id: string; status: string; isCaptain: boolean; amount: number }

/** What a payment recorded on this rider's page has to cover. A team's price is on its captain, unless each rider has a share. */
export function entryDue(type: string, riderId: string, riders: Rider[]): number {
    const going = riders.filter(r => r.status !== 'CANCELLED');
    if (type === 'team') return going.find(r => r.id === riderId)?.amount || going.find(r => r.isCaptain)?.amount || 0;
    return going.reduce((sum, r) => sum + r.amount, 0);
}

/** Tickets bought together are saved within moments of each other. */
export function sameOrder<T extends { id: string; createdAt: string }>(ticket: T, all: T[]): string[] {
    const at = Date.parse(ticket.createdAt);
    return all.filter(t => Math.abs(Date.parse(t.createdAt) - at) < 60_000).map(t => t.id);
}

export const savedWords = (amount: number, problem: string | null | undefined): string =>
    (problem ? `${kes(amount)} saved, but it does not fit what was to be paid. Decide on it in Payments, under To sort out.` : `Payment of ${kes(amount)} recorded.`);
