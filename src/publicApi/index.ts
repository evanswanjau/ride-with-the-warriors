/**
 * Every public API call, typed. Public pages call these; none of them builds a URL
 * or a header itself (see http.ts).
 */
import { request } from './http';
import type { PricingCategory } from '../types';
import type { Donation, Enquiry, FeedbackForm, HostedPhoto, PublicEvent, RaffleTicketStatus, ReportItem, RiderReport } from './types';

export { PublicApiError } from './http';
export type * from './types';

const id = (v: string) => encodeURIComponent(v);

export const publicApi = {
    events: {
        current: () => request<{ event: PublicEvent }>('/events/current'),
    },

    /** The current event's price list (one row per category). */
    priceList: () => request<{ categories: PricingCategory[] }>('/registrations/config/categories'),

    enquiry: (form: Enquiry) => request<{ ok?: boolean }>('/enquiry', { method: 'POST', body: form }),

    notify: (form: { email: string; firstName?: string }) => request<{ ok?: boolean }>('/notify', { method: 'POST', body: form }),

    feedback: (form: FeedbackForm) => request<{ notifyRegistered?: boolean }>('/feedback', { method: 'POST', body: form }),

    gallery: () => request<{ cloudName: string | null; photos: HostedPhoto[] }>('/gallery'),

    donations: {
        create: (form: { amount: string; name: string; email: string; phone: string }) =>
            request<{ donationId: string; donationToken: string }>('/donations', { method: 'POST', body: form, session: true }),
        pay: (form: { donationId: string; donationToken: string; phoneNumber: string }) =>
            request<{ ok?: boolean }>('/donations/pay/stk-push', { method: 'POST', body: form, session: true }),
        /** `token` (from create) proves this browser made the donation. */
        status: (donationId: string, token: string) =>
            request<{ donation?: Donation }>(`/donations/${id(donationId)}`, { headers: { 'X-Donation-Token': token }, session: true }),
    },

    raffle: {
        ticket: (ticketId: string) => request<{ ticket?: RaffleTicketStatus }>(`/raffle/${id(ticketId)}`, { session: true }),
        pay: (form: { ticketIds: string[]; phoneNumber: string }) =>
            request<{ success?: boolean }>('/raffle/pay/stk-push', { method: 'POST', body: form, session: true }),
        /** Removes all the account's unpaid tickets for the current event. 409 PAYMENT_IN_PROGRESS while one is being paid. */
        removeUnpaid: () => request<{ removed: number }>('/raffle/unpaid', { method: 'DELETE', session: true }),
    },

    /** "I paid, but got no confirmation": an admin checks it. 409 REPORT_OPEN while one is waiting. */
    reportPayment: (item: ReportItem, details: { mpesaCode: string; amountKes: number; phone: string; note?: string }) =>
        request<{ report: RiderReport }>('/payment-reports', { method: 'POST', body: { ...item, ...details }, session: true }),

    referrals: {
        click: (code: string) => request<{ ok?: boolean }>('/referrals/click', { method: 'POST', body: { code } }),
    },
};
export { entriesApi, invitesApi, meApi, payLinksApi, registrationsApi } from './entries';
export type * from './entryTypes';
export { unsubscribeApi, type Unsubscribe } from './unsubscribe';
