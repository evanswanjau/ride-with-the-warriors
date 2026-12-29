/**
 * Every admin API call, typed. Pages call these; none of them builds a URL or
 * touches the token itself (see http.ts).
 *
 * Every list, total and export takes the event year chosen in the header
 * (`undefined` means every year).
 */
import type { AdminUser, PricingCategory } from '../../../types';
import type {
    AdminAccount, DeskEntryRider, RiderCounts, RiderToPay, AdminBikeHire, BikeHireList, AdminInviteRow, AdminEvent, FeedbackList, AdminRaffleTicket, AdminReferral, DonationList, PaymentList, RaffleList,
    AdminRegistration, BulkMessage, CheckInItem, LatestItem, CheckInMarks, RegistrationHistory, RegistrationList, OptionCounts, RiderDetail, RiderDetailsEdit, EventChanges, EventWindow, MessagePreview, ReachNumbers, SendResult, DashboardData, ReferralList, SmsBalance, SummaryStats, CheckInFound, EnquiryList, AdminEnquiry, EntryGiven, EventReadiness, PaidItem, PaymentReport, AnnouncementKind, AnnouncementList, AnnouncementPreview, SentList, SentStatus, UnmatchedMoney, Waitlist,
} from '../../../adminTypes';
import { requestBlob, requestJson, send, type Query } from './http';
import type { Area } from '../access';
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
        /** The account as it is now: a super admin may have changed what it can open. */
        me: () => requestJson<{ admin: AdminUser }>('/admin/auth/me'),
        logout: () => requestJson<{ ok: boolean }>('/admin/auth/logout', { method: 'POST' }),
        invite: (token: string) =>
            requestJson<{ invite: { email: string; name: string; role: string; areas: string[]; expiresAt: string; reset?: boolean } }>(`/admin/auth/invite/${encodeURIComponent(token)}`, { auth: false }),
        acceptInvite: (token: string, password: string) =>
            requestJson<{ token: string; admin: AdminUser }>(`/admin/auth/invite/${encodeURIComponent(token)}`, { method: 'POST', body: { password }, auth: false }),
        /** Emails a link to set a new password. The answer is the same for an email that is not an admin's. */
        forgot: (email: string) => requestJson<{ message: string }>('/admin/auth/forgot', { method: 'POST', body: { email }, auth: false }),
        changePassword: (current: string, password: string) => requestJson<{ ok: boolean }>('/admin/auth/password', { method: 'POST', body: { current, password } }),
    },

    events: {
        current: () => requestJson<{ event: AdminEvent }>('/events/current', { auth: false }),
        list: () => requestJson<{ events: AdminEvent[] }>('/admin/events'),
        /** Starts a year; circuits and prices are copied from the newest earlier year. */
        create: (year: number) => requestJson<{ event: AdminEvent; copiedPricingFrom: number | null }>('/admin/events', { method: 'POST', body: { year } }),
        update: (year: number, changes: EventChanges) => requestJson<{ event: AdminEvent }>(`/admin/events/${year}`, { method: 'PATCH', body: changes }),
        setWindow: (year: number, what: EventWindow, action: 'open' | 'close') =>
            requestJson<{ event: AdminEvent }>(`/admin/events/${year}/${what}/${action}`, { method: 'POST' }),
        /** What must be in place before registration opens. */
        readiness: (year: number) => requestJson<EventReadiness>(`/admin/events/${year}/readiness`),
    },

    admins: {
        list: () => requestJson<{ admins: AdminAccount[]; invites: AdminInviteRow[] }>('/admin/admins'),
        invite: (input: { email: string; name: string; role: AdminRole; areas?: Area[] }) =>
            requestJson<{ invite: AdminInviteRow }>('/admin/admins/invites', { method: 'POST', body: input }),
        revokeInvite: (id: string) => requestJson<{ ok: boolean }>(`/admin/admins/invites/${encodeURIComponent(id)}`, { method: 'DELETE' }),
        update: (id: string, change: { role?: AdminRole; areas?: Area[]; disabled?: boolean }) =>
            requestJson<{ admin: AdminAccount }>(`/admin/admins/${encodeURIComponent(id)}`, { method: 'PATCH', body: change }),
        /** Emails them a link to set a new password. */
        sendResetLink: (id: string) => requestJson<{ ok: boolean }>(`/admin/admins/${encodeURIComponent(id)}/reset-link`, { method: 'POST' }),
    },

    dashboard: (year: Year) => requestJson<DashboardData>('/admin/dashboard', { query: { year } }),
    latest: (year: Year, take: number) => requestJson<{ latest: LatestItem[] }>('/admin/dashboard/latest', { query: { year, take } }),

    pricingCategories: (year: Year) =>
        requestJson<{ categories: PricingCategory[] }>('/registrations/config/categories', { auth: false, query: { year } }),

    registrations: {
        list: (query: Query) => requestJson<RegistrationList>('/admin/registrations', { query }),
        /** The same list's numbers, without the riders. */
        counts: (query: Query) => requestJson<RiderCounts>('/admin/registrations/counts', { query }),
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
        /** Cancels one rider, or takes them off an entry that is still being made (`removed`). */
        cancelRider: (id: string, reason: string) =>
            requestJson<{ ok: boolean; removed: boolean }>(`/admin/registrations/${encodeURIComponent(id)}/cancel-rider`, { method: 'POST', body: { reason } }),
        /** `categoryNow`: the category their birth date gives them, when it is not the one they have. `applyCategory` gives it to them. */
        editDetails: (id: string, edit: RiderDetailsEdit & { reason: string; applyCategory?: boolean }) =>
            requestJson<{ registration: AdminRegistration; changed: string[]; categoryNow?: { category: string; amountKes?: number } | null }>(`/admin/registrations/${encodeURIComponent(id)}/details`, { method: 'PATCH', body: edit }),
        move: (id: string, toRegistrationId: string, reason: string) =>
            requestJson<{ registration: AdminRegistration }>(`/admin/registrations/${encodeURIComponent(id)}/move`, { method: 'POST', body: { toRegistrationId, reason } }),
        addRefundNote: (id: string, note: string, amountKes: number | null) =>
            requestJson<{ note: RegistrationHistory['notes'][number] }>(`/admin/registrations/${encodeURIComponent(id)}/refund-notes`, { method: 'POST', body: { note, amountKes } }),
        history: (id: string) => requestJson<RegistrationHistory>(`/admin/registrations/${encodeURIComponent(id)}/history`),
    },

    payments: {
        list: (query: Query) => requestJson<PaymentList>('/admin/payments', { query }),
        /** Up to ten riders by name, bib, phone or team, with what is still to be paid. */
        findRiders: (q: string, year: Year) => requestJson<{ riders: RiderToPay[] }>('/admin/payments/riders', { query: { q, year } }),
        /** Settles a payment that does not match: accept pays what it was for, reject marks it as not gone through. */
        resolve: (id: string, action: 'accept' | 'reject', note?: string) =>
            requestJson<{ ok: boolean }>(`/admin/payments/${encodeURIComponent(id)}/resolve`, { method: 'POST', body: { action, note } }),
        stats: (year: Year) => requestJson<SummaryStats>('/admin/payments/stats/summary', { query: { year } }),
        /** M-Pesa money the site never heard about: pays the item, with the usual confirmation. */
        match: (item: PaidItem, money: { mpesaCode: string; amountKes: number; note: string }) =>
            requestJson<{ payment: { problem?: string | null } }>('/admin/payments/match', { method: 'POST', body: { ...item, ...money } }),
        recordCash: (item: PaidItem, money: { method: 'CASH' | 'BANK'; reference?: string; amountKes: number; note: string }) =>
            requestJson<{ payment: { problem?: string | null } }>('/admin/payments/record', { method: 'POST', body: { ...item, ...money } }),
        /** Closes money that could not do its job. */
        problem: (id: string, decision: { action: 'refunded' | 'ok'; note: string; amountKes?: number }) =>
            requestJson<unknown>(`/admin/payments/${encodeURIComponent(id)}/problem`, { method: 'POST', body: decision }),
        /** Riders who paid and got no confirmation, of every year. */
        reports: () => requestJson<{ reports: PaymentReport[] }>('/admin/payments/reports'),
        approveReport: (id: string, checked: { mpesaCode: string; amountKes: number }) =>
            requestJson<{ payment: { problem?: string | null } }>(`/admin/payments/reports/${encodeURIComponent(id)}/approve`, { method: 'POST', body: checked }),
        rejectReport: (id: string, reason: string) => requestJson<{ ok: boolean }>(`/admin/payments/reports/${encodeURIComponent(id)}/reject`, { method: 'POST', body: { reason } }),
        unmatched: () => requestJson<{ unmatched: UnmatchedMoney[] }>('/admin/payments/unmatched'),
        closeUnmatched: (id: string, note: string) => requestJson<{ ok: boolean }>(`/admin/payments/unmatched/${encodeURIComponent(id)}/close`, { method: 'POST', body: { note } }),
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

    announcements: {
        /** The server counts everyone for this: do not ask again and again. */
        list: (year: number) => requestJson<AnnouncementList>('/admin/announcements', { query: { year } }),
        /** Sends nothing. */
        preview: (kind: AnnouncementKind, year: number) => requestJson<AnnouncementPreview>(`/admin/announcements/${kind}/preview`, { query: { year } }),
        /** Sends to real people, once. The others go by themselves. */
        sendThanks: (year: number) => requestJson<{ emails: number; sms: number }>('/admin/announcements/thanks/send', { method: 'POST', query: { year } }),
    },

    bibs: {
        start: (query: Query) => requestJson<{ jobId: string; total: number }>('/admin/bibs/generate/start', { method: 'POST', query }),
        /** Server-sent events: `data: {"type":"progress"|"done"|"error", ...}` lines. */
        progress: (jobId: string) => send(`/admin/bibs/generate/progress/${encodeURIComponent(jobId)}`),
        download: (jobId: string) => requestBlob(`/admin/bibs/generate/download/${encodeURIComponent(jobId)}`),
        /** Riders with a place and no bib get theirs. */
        assignMissing: (year: number) => requestJson<{ assigned: number; stillMissing: number }>('/admin/bibs/assign-missing', { method: 'POST', body: { year } }),
    },

    checkIn: {
        search: (q: string, year: Year) => requestJson<CheckInFound>('/admin/checkin', { query: { q, year } }),
        mark: (registrationId: string, item: CheckInItem, given: boolean) =>
            requestJson<{ checkIn: CheckInMarks }>(`/admin/checkin/${encodeURIComponent(registrationId)}`, { method: 'POST', body: { item, given } }),
        entry: (entryId: string) => requestJson<{ riders: DeskEntryRider[] }>(`/admin/checkin/entry/${encodeURIComponent(entryId)}`),
        /** Gives everyone in the entry who does not have it yet. */
        markEntry: (entryId: string, item: 'bib' | 'tshirt') => requestJson<EntryGiven>(`/admin/checkin/entry/${encodeURIComponent(entryId)}`, { method: 'POST', body: { item } }),
    },

    waitlist: (query: Query) => requestJson<Waitlist>('/admin/waitlist', { query }),

    enquiries: {
        list: (query: Query) => requestJson<EnquiryList>('/admin/enquiries', { query }),
        setDone: (id: string, done: boolean) => requestJson<{ enquiry: AdminEnquiry }>(`/admin/enquiries/${encodeURIComponent(id)}`, { method: 'PATCH', body: { done } }),
    },

    /** Every SMS and email the site sent, or tried to. */
    sent: {
        list: (query: Query) => requestJson<SentList>('/admin/notifications', { query }),
        summary: () => requestJson<{ counts: Partial<Record<SentStatus, number>> }>('/admin/notifications/summary'),
        retry: (id: string) => requestJson<{ ok: boolean }>(`/admin/notifications/${encodeURIComponent(id)}/retry`, { method: 'POST' }),
        /** The failed ones of the last week, without those that are too late to be of use. */
        retryFailed: () => requestJson<{ requeued: number }>('/admin/notifications/retry-failed', { method: 'POST' }),
    },

    /** Server-built CSV files, each with the same filters as its list; every year when `year` is undefined. */
    exports: {
        registrations: (query: Query) => requestBlob('/admin/exports/registrations.csv', { query }),
        raffle: (query: Query) => requestBlob('/admin/exports/raffle.csv', { query }),
        donations: (query: Query) => requestBlob('/admin/exports/donations.csv', { query }),
        payments: (query: Query) => requestBlob('/admin/exports/payments.csv', { query }),
        feedback: (query: Query) => requestBlob('/admin/exports/feedback.csv', { query }),
        waitlist: (query: Query) => requestBlob('/admin/exports/waitlist.csv', { query }),
        enquiries: (query: Query) => requestBlob('/admin/exports/enquiries.csv', { query }),
    },
};
