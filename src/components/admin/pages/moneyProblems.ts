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

interface Rider { status: string; amount: number; bikeUnpaid: boolean }

/**
 * What a payment for an entry has to cover, or undefined when the server's answer does not say:
 * a team may pay rider by rider, and an unpaid hire bike is not in the riders' amounts.
 */
export function entryDue(type: string, riders: Rider[]): number | undefined {
    if (type === 'team' || riders.some(r => r.bikeUnpaid)) return undefined;
    return riders.filter(r => r.status !== 'CANCELLED').reduce((sum, r) => sum + r.amount, 0);
}

/** What happens to an amount that is not what is due. `anyAmount`: raffle tickets and donations become paid by any amount. */
export function amountWords(amount: number | null, due: number | undefined, anyAmount: boolean): string | null {
    if (!amount || !due || amount === due) return null;
    const off = `${kes(Math.abs(amount - due))} ${amount < due ? 'less' : 'more'} than the ${kes(due)} to be paid.`;
    return `${off} ${anyAmount ? 'It still becomes paid in full.' : 'It is saved and waits for a decision in Payments, under To sort out.'}`;
}

/** Tickets bought together are saved within moments of each other. */
export function sameOrder<T extends { id: string; createdAt: string }>(ticket: T, all: T[]): string[] {
    const at = Date.parse(ticket.createdAt);
    return all.filter(t => Math.abs(Date.parse(t.createdAt) - at) < 60_000).map(t => t.id);
}

export const savedWords = (amount: number, problem: string | null | undefined): string =>
    (problem ? `${kes(amount)} saved, but it does not fit what was to be paid. Decide on it in Payments, under To sort out.` : `Payment of ${kes(amount)} recorded.`);
