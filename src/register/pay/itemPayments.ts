/**
 * How raffle tickets, a donation and a hire bike are paid and checked, for usePrompt.ts. (An entry
 * is paid from PaymentPage.tsx and PayLinkPage.tsx.)
 */
import { isPaid } from '../../portal/format';
import { meApi, PublicApiError, publicApi } from '../../publicApi';
import type { PayCheck } from './promptFlow';

const PAID: PayCheck = { state: 'paid' };
const PENDING: PayCheck = { state: 'pending' };

/** Tickets bought together: one prompt pays them all, so the first one tells how it went. */
export function rafflePayment(ticketIds: string[]) {
    const check = async (): Promise<PayCheck> => {
        const { ticket } = await publicApi.raffle.ticket(ticketIds[0]);
        if (isPaid(ticket?.status ?? '')) return PAID;
        const report = ticket?.paymentReport ?? null;
        return ticket?.paymentFailed ? { state: 'failed', reason: ticket.failureReason ?? '', report } : { state: 'pending', report };
    };
    const send = async (phoneNumber: string) => {
        try {
            await publicApi.raffle.pay({ ticketIds, phoneNumber });
        } catch (e) {
            // The server looks for unpaid tickets only, so paid ones are "not found".
            const gone = e instanceof PublicApiError && e.code === 'NOT_FOUND';
            if (gone && (await check().catch(() => PENDING)).state === 'paid') throw new PublicApiError('These tickets are paid.', 400, 'ALREADY_PAID');
            throw e;
        }
    };
    return { send, check };
}

/** A bike hired after the entry was paid. The server does not say when M-Pesa refused, only when it is paid. */
export const bikePayment = (bikeHireId: string) => ({
    send: (phoneNumber: string) => meApi.payBikeHire(bikeHireId, phoneNumber),
    check: async (): Promise<PayCheck> => {
        const { bikeHire } = await meApi.bikeHire(bikeHireId);
        return bikeHire.status === 'PAID' ? PAID : { state: 'pending', report: bikeHire.paymentReport ?? null };
    },
});

export interface DonationForm { amount: string; name: string; email: string }

/**
 * A donation is saved on the server, then paid. Sending again pays the same one; changing the
 * amount or the donor makes another. Every one made on this page is checked, so money given to an
 * earlier one is thanked for, not asked for again.
 */
export function createDonationPayment() {
    /** `token` proves this browser made the donation. Newest last. */
    const made: { id: string; token: string; amount: number; key: string }[] = [];
    let paid: number | null = null;

    const send = async (form: DonationForm, phoneNumber: string) => {
        const key = JSON.stringify([form.amount, form.name, form.email]);
        if (made.at(-1)?.key !== key) {
            const saved = await publicApi.donations.create({ ...form, phone: phoneNumber })
                // No prompt was sent yet: whatever went wrong here, no money can have moved.
                .catch((e: unknown) => { throw new Error(e instanceof Error ? e.message : 'The donation could not be saved. Try again.'); });
            made.push({ id: saved.donationId, token: saved.donationToken, amount: Number(form.amount), key });
        }
        const { id, token } = made.at(-1)!;
        await publicApi.donations.pay({ donationId: id, donationToken: token, phoneNumber });
    };

    const check = async (): Promise<PayCheck> => {
        const now = await Promise.all(made.map(d => publicApi.donations.status(d.id, d.token).then(r => r.donation).catch(() => undefined)));
        const done = now.findIndex(d => d?.status === 'PAID');
        if (done >= 0) { paid = made[done].amount; return PAID; }
        const last = now.at(-1);
        // Not reached: it says nothing about the report either.
        if (!last) return PENDING;
        const report = last.paymentReport ?? null;
        return last.status === 'FAILED' ? { state: 'failed', reason: last.failureReason ?? '', report } : { state: 'pending', report };
    };

    return {
        send, check,
        /** KES of the donation that was paid, once check has seen it. */
        paidAmount: () => paid ?? made.at(-1)?.amount ?? 0,
        /** The newest donation's id, to give to support. */
        id: () => made.at(-1)?.id ?? null,
        /** The newest donation, to report a payment for. */
        item: () => { const last = made.at(-1); return last ? { donationId: last.id, donationToken: last.token } : null; },
    };
}
