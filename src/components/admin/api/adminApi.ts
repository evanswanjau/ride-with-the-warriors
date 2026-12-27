/**
 * Every admin API call, typed. Pages call these; none of them builds a URL or
 * touches the token itself (see http.ts).
 *
 * Every list, total and export takes the event year chosen in the header
 * (`undefined` means every year).
 */
import type { AdminUser, PricingCategory } from '../../../types';
import type {
    AdminAccount, AdminBikeHire, BikeHireList, AdminInviteRow, AdminEvent, FeedbackList, AdminRaffleTicket, AdminReferral, DonationList, PaymentList, RaffleList,
    AdminRegistration, BulkMessage, CheckInItem, LatestItem, CheckInMarks, CheckInRider, RegistrationHistory, RegistrationList, OptionCounts, RiderDetail, RiderDetailsEdit, EventChanges, EventWindow, MessagePreview, ReachNumbers, SendResult, DashboardData, ReferralList, SmsBalance, SummaryStats,
} from '../../../adminTypes';
import { requestBlob, requestJson, send, type Query } from './http';
import type { AdminRole } from '../roles';

type Year = number | undefined;

export interface NewReferral {
    code: string;
    influencerName: string;
    influencerEmail: string;
    influencerPhone: string;
}

export const adminApi = {
    auth: {
        login: (email: string, password: string) =>
            requestJson<{ token: string; admin: AdminUser }>('/admin/auth/login', { method: 'POST', body: { email, password }, auth: false }),
        logout: () => requestJson<{ ok: boolean }>('/admin/auth/logout', { method: 'POST' }),
        invite: (token: string) =>
            requestJson<{ invite: { email: string; name: string; role: string; expiresAt: string } }>(`/admin/auth/invite/${encodeURIComponent(token)}`, { auth: false }),
        acceptInvite: (token: string, password: string) =>
            requestJson<{ token: string; admin: AdminUser }>(`/admin/auth/invite/${encodeURIComponent(token)}`, { method: 'POST', body: { password }, auth: false }),
    },

    events: {
        current: () => requestJson<{ event: AdminEvent }>('/events/current', { auth: false }),
        list: () => requestJson<{ events: AdminEvent[] }>('/admin/events'),
        /** Starts a year; circuits and prices are copied from the newest earlier year. */
        create: (year: number) => requestJson<{ event: AdminEvent; copiedPricingFrom: number | null }>('/admin/events', { method: 'POST', body: { year } }),
        update: (year: number, changes: EventChanges) => requestJson<{ event: AdminEvent }>(`/admin/events/${year}`, { method: 'PATCH', body: changes }),
        setWindow: (year: number, what: EventWindow, action: 'open' | 'close') =>
            requestJson<{ event: AdminEvent }>(`/admin/events/${year}/${what}/${action}`, { method: 'POST' }),
    },

    admins: {
        list: () => requestJson<{ admins: AdminAccount[]; invites: AdminInviteRow[] }>('/admin/admins'),
        invite: (input: { email: string; name: string; role: AdminRole }) =>
            requestJson<{ invite: AdminInviteRow }>('/admin/admins/invites', { method: 'POST', body: input }),
        revokeInvite: (id: string) => requestJson<{ ok: boolean }>(`/admin/admins/invites/${encodeURIComponent(id)}`, { method: 'DELETE' }),
        update: (id: string, change: { role?: AdminRole; disabled?: boolean }) =>
            requestJson<{ admin: AdminAccount }>(`/admin/admins/${encodeURIComponent(id)}`, { method: 'PATCH', body: change }),
    },

    dashboard: (year: Year) => requestJson<DashboardData>('/admin/dashboard', { query: { year } }),
    latest: (year: Year, take: number) => requestJson<{ latest: LatestItem[] }>('/admin/dashboard/latest', { query: { year, take } }),

    pricingCategories: (year: Year) =>
        requestJson<{ categories: PricingCategory[] }>('/registrations/config/categories', { auth: false, query: { year } }),

    registrations: {
        list: (query: Query) => requestJson<RegistrationList>('/admin/registrations', { query }),
        /** Riders per option of each filter, with the other filters applied. */
        options: (query: Query) => requestJson<{ options: OptionCounts }>('/admin/registrations/options', { query }),
        /** One rider with everyone in their entry. */
        one: (id: string) => requestJson<RiderDetail>(`/admin/registrations/${encodeURIComponent(id)}`),
        stats: (year: Year) => requestJson<SummaryStats>('/admin/registrations/stats/summary', { query: { year } }),
        /** The whole entry takes the status. Cancelling has its own call below. */
        setStatus: (id: string, status: string, reason: string) =>
            requestJson<{ registration: AdminRegistration }>(`/admin/registrations/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status, reason } }),
        /** Cancels the rider's whole entry; rows, bibs and payments are kept. */
        cancel: (id: string, reason: string) =>
            requestJson<{ ok: boolean; cancelled: number }>(`/admin/registrations/${encodeURIComponent(id)}/cancel`, { method: 'POST', body: { reason } }),
        editDetails: (id: string, edit: RiderDetailsEdit & { reason: string }) =>
            requestJson<{ registration: AdminRegistration; changed: string[] }>(`/admin/registrations/${encodeURIComponent(id)}/details`, { method: 'PATCH', body: edit }),
        move: (id: string, toRegistrationId: string, reason: string) =>
            requestJson<{ registration: AdminRegistration }>(`/admin/registrations/${encodeURIComponent(id)}/move`, { method: 'POST', body: { toRegistrationId, reason } }),
        addRefundNote: (id: string, note: string, amountKes: number | null) =>
            requestJson<{ note: RegistrationHistory['notes'][number] }>(`/admin/registrations/${encodeURIComponent(id)}/refund-notes`, { method: 'POST', body: { note, amountKes } }),
        history: (id: string) => requestJson<RegistrationHistory>(`/admin/registrations/${encodeURIComponent(id)}/history`),
    },

    payments: {
        list: (query: Query) => requestJson<PaymentList>('/admin/payments', { query }),
        /** Settles a payment that does not match: accept pays what it was for, reject marks it as not gone through. */
        resolve: (id: string, action: 'accept' | 'reject', note?: string) =>
            requestJson<{ ok: boolean }>(`/admin/payments/${encodeURIComponent(id)}/resolve`, { method: 'POST', body: { action, note } }),
        stats: (year: Year) => requestJson<SummaryStats>('/admin/payments/stats/summary', { query: { year } }),
    },

    raffle: {
        list: (query: Query) => requestJson<RaffleList>('/admin/raffle', { query }),
        setStatus: (id: string, status: string) =>
            requestJson<{ ticket: AdminRaffleTicket }>(`/admin/raffle/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status } }),
        remove: (id: string) => requestJson<{ ok: boolean }>(`/admin/raffle/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    },

    donations: {
        list: (query: Query) => requestJson<DonationList>('/admin/donations', { query }),
        stats: (year: Year) => requestJson<SummaryStats>('/admin/donations/stats/summary', { query: { year } }),
        remove: (id: string) => requestJson<{ success: boolean }>(`/admin/donations/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    },

    referrals: {
        list: (query: Query) => requestJson<ReferralList>('/admin/referrals', { query }),
        create: (referral: NewReferral) => requestJson<{ referral: AdminReferral }>('/admin/referrals', { method: 'POST', body: referral }),
        update: (id: string, change: Partial<Omit<NewReferral, 'code'>> & { isActive?: boolean }) =>
            requestJson<{ referral: AdminReferral }>(`/admin/referrals/${encodeURIComponent(id)}`, { method: 'PATCH', body: change }),
        /** The list's codes, then the tickets bought with them. */
        exportCsv: (query: Query) => requestBlob('/admin/referrals/export', { query }),
    },

    bikeHires: {
        list: (query: Query) => requestJson<BikeHireList>('/admin/bike-hires', { query }),
        /** Check-in's mark for the bike follows the status. */
        setStatus: (id: string, status: AdminBikeHire['status']) =>
            requestJson<AdminBikeHire>(`/admin/bike-hires/${encodeURIComponent(id)}/status`, { method: 'POST', body: { status } }),
    },

    feedback: (query: Query) => requestJson<FeedbackList>('/admin/feedback', { query }),

    messages: {
        smsBalance: () => requestJson<SmsBalance>('/admin/email/sms-balance'),
        /** Counts who a message reaches. Its texts may be only their {names}: those decide who can share one message. */
        reach: (message: BulkMessage) => requestJson<ReachNumbers>('/admin/email/recipients', { method: 'POST', body: message }),
        /** Sends nothing. */
        preview: (message: BulkMessage) => requestJson<MessagePreview>('/admin/email/bulk-send', { method: 'POST', body: { ...message, testMode: true } }),
        /** Sends to real people. Refused unless it is exactly what the preview showed; the same preview never sends twice. */
        send: (message: BulkMessage, preview: MessagePreview) =>
            requestJson<SendResult>('/admin/email/bulk-send', { method: 'POST', body: { ...message, testMode: false, check: preview.check, sendId: preview.sendId } }),
    },

    bibs: {
        start: (query: Query) => requestJson<{ jobId: string; total: number }>('/admin/bibs/generate/start', { method: 'POST', query }),
        /** Server-sent events: `data: {"type":"progress"|"done"|"error", ...}` lines. */
        progress: (jobId: string) => send(`/admin/bibs/generate/progress/${encodeURIComponent(jobId)}`),
        download: (jobId: string) => requestBlob(`/admin/bibs/generate/download/${encodeURIComponent(jobId)}`),
    },

    checkIn: {
        search: (q: string, year: Year) => requestJson<{ year: number; riders: CheckInRider[] }>('/admin/checkin', { query: { q, year } }),
        mark: (registrationId: string, item: CheckInItem, given: boolean) =>
            requestJson<{ checkIn: CheckInMarks }>(`/admin/checkin/${encodeURIComponent(registrationId)}`, { method: 'POST', body: { item, given } }),
    },

    /** Server-built CSV files, each with the same filters as its list; every year when `year` is undefined. */
    exports: {
        registrations: (query: Query) => requestBlob('/admin/exports/registrations.csv', { query }),
        raffle: (query: Query) => requestBlob('/admin/exports/raffle.csv', { query }),
        donations: (query: Query) => requestBlob('/admin/exports/donations.csv', { query }),
        payments: (query: Query) => requestBlob('/admin/exports/payments.csv', { query }),
        feedback: (query: Query) => requestBlob('/admin/exports/feedback.csv', { query }),
    },
};
