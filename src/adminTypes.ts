// Shapes of admin API responses, limited to the fields the admin UI reads.

export interface AdminRegistration {
    id: string;
    bibNumber?: string | null;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
    teamName?: string | null;
    tshirtSize?: string | null;
    emergencyContactName?: string | null;
    emergencyPhone?: string | null;
    idNumber?: string | null;
    dob?: string | null;
    gender?: string | null;
    isCaptain?: boolean;
    guardianName?: string | null;
    eventYear?: number;
    /** The entry (team, family or one rider) the rider belongs to. */
    registrationGroupId?: string | null;
    type: string;
    circuitId: string;
    category: string;
    totalAmount: number;
    mpesaCode?: string | null;
    status: string;
    createdAt: string;
    isMilitary?: boolean;
    rank?: string | null;
    service?: string | null;
    serviceNumber?: string | null;
    unit?: string | null;
}

export type PaidFor = 'registration' | 'raffle' | 'donation' | 'bike';

/** What M-Pesa reported against what was asked; only the parts that differ. */
interface PaymentParts { amount?: number | string; phone?: string }

/** Paid twice, for something cancelled, for something deleted, too little, too much. */
export type MoneyProblem = 'DUPLICATE' | 'CANCELLED' | 'NO_ITEM' | 'SHORT' | 'EXTRA';

export interface AdminPayment {
    id: string;
    amount: number;
    status: string;
    phone?: string | null;
    mpesaReceiptNumber?: string | null;
    createdAt: string;
    registrationId?: string | null;
    paidFor: PaidFor | null;
    /** The rider, ticket buyer or donor, and the admin page that shows them. */
    payer: { name: string; link: string } | null;
    teamName: string | null;
    bibNumber: string | null;
    ticketNumbers: string[];
    /** Why it did not work, in plain words. */
    reason: string | null;
    /** Money that could not do its job: it is PAID, and waits for a decision until `problemResolvedAt`. */
    problem?: MoneyProblem | null;
    problemResolvedAt?: string | null;
    /** What an admin wrote when they decided. */
    problemNote?: string | null;
    /** M-Pesa when absent. */
    method?: string | null;
    /** Only while it waits for an admin's decision. */
    mismatch: { expected: PaymentParts; received: PaymentParts; receipt: string | null } | null;
}

/** GET /admin/payments */
export interface PaymentList {
    payments: AdminPayment[];
    pagination: Pagination;
    /** The filtered list, all pages. */
    totals: { count: number; paidKes: number; /** Given back, out of `paidKes`. */ refundedKes?: number; netKes?: number };
    /** Payments per status, whatever the tab. */
    counts: Record<string, number>;
    /** The ones still to sort out. */
    problems: Record<ProblemKind, number>;
    purposes: { value: PaidFor; count: number }[];
}

/** What a payment recorded by hand is for. */
export type PaidItem = { registrationId: string } | { raffleTicketIds: string[] } | { donationId: string } | { bikeHireId: string };

/** GET /admin/payments/unmatched: money that came in for a reference the site does not know. */
export interface UnmatchedMoney {
    id: string;
    reference: string;
    receipt: string | null;
    amountKes: number | null;
    phone: string | null;
    createdAt: string;
}

/** GET /admin/payments/reports: a rider who paid and got no confirmation. The names are as they are now. */
export interface PaymentReport {
    id: string;
    createdAt: string;
    purpose: 'REGISTRATION' | 'RAFFLE' | 'DONATION' | 'BIKE_HIRE';
    /** One rider's share of a team, not the whole entry. */
    riderShare: boolean;
    registrationId: string | null;
    mpesaCode: string;
    amountKes: number;
    phone: string;
    note: string | null;
    eventYear: number;
    dueKes: number | null;
    forName: string | null;
    teamName: string | null;
    /** Riders of the entry, or tickets. */
    count: number;
    sentBy: { name: string | null; phone: string | null; email: string | null };
    /** False once the item is cancelled or removed. */
    canApprove: boolean;
    /** The payment that already has this code. */
    codeOnPayment: string | null;
}

export type ProblemKind = 'FLAGGED' | 'FAILED' | 'EXPIRED';

/** A new entry or a received payment, for the Overview. */
export interface LatestItem {
    kind: 'ENTRY' | 'PAYMENT';
    name: string | null;
    riders: number | null;
    circuit: string | null;
    amount: number | null;
    purpose: string | null;
    registrationId: string | null;
    /** What finds the payment in the Payments list. */
    payment?: string | null;
    /** What finds the tickets or the donation in their own list. */
    paymentId?: string | null;
    donationId?: string | null;
    at: string;
}

/** One Kenyan day of the year's numbers. */
export interface DayStats {
    day: string;
    revenue: number;
    registrations: number;
    paid: number;
    unpaid: number;
    cancelled: number;
}

export interface AdminRaffleTicket {
    id: string;
    ticketNumber?: string | null;
    firstName: string;
    lastName: string;
    email?: string | null;
    phoneNumber?: string | null;
    idNumber?: string | null;
    gender?: string | null;
    referralCode?: string | null;
    mpesaCode?: string | null;
    priceKes?: number | null;
    /** There is a payment, or a try, to open. */
    hasPayment?: boolean;
    status: string;
    createdAt: string;
}

/** GET /admin/raffle */
export interface RaffleList {
    tickets: AdminRaffleTicket[];
    pagination: Pagination;
    /** `sold`: paid tickets of the whole year; the others follow the filters. */
    totals: { count: number; paidKes: number; sold: number };
    counts: Record<string, number>;
    /** Tickets per referral code, most first; NONE is without one. */
    referrals: { value: string; count: number }[];
}

export interface AdminDonation {
    id: string;
    name?: string | null;
    email?: string | null;
    phone?: string | null;
    amount: number;
    mpesaCode?: string | null;
    /** There is a payment, or a try, to open. */
    hasPayment?: boolean;
    status: string;
    createdAt: string;
}

/** GET /admin/donations */
export interface DonationList {
    donations: AdminDonation[];
    pagination: Pagination;
    totals: { count: number; paidKes: number };
    counts: Record<string, number>;
}

export interface AdminReferral {
    id: string;
    code: string;
    influencerName: string;
    influencerEmail?: string | null;
    influencerPhone?: string | null;
    isActive: boolean;
    /** Over every year; the tickets are the chosen year's. */
    clicks: number;
    totalTickets: number;
    paidTickets: number;
}

export interface Pagination {
    page?: number;
    pages?: number;
    total?: number;
    [key: string]: unknown;
}

interface LabelCount {
    label: string;
    count?: number;
    pct?: number;
    color?: string;
}

export interface DashboardData {
    summary?: {
        registrations?: { total?: number; paid?: number; unpaid?: number; cancelled?: number; complimentary?: number; /** Not paid for over 7 days. */ late?: number };
        raffle?: { total?: number; paid?: number; revenue?: number };
    };
    demographics?: {
        genderBreakdown?: LabelCount[];
        militaryBreakdown?: LabelCount[];
        tshirtBreakdown?: { size: string; count: number }[];
    };
    hourlyIntensity?: { hour: string; registrations: number }[];
    dailyStats?: DayStats[];
    ageDistribution?: { band: string; count: number }[];
    circuits?: { id: string; title: string; distanceKm: number | null; riders: number; revenue?: number }[];
    money?: { payments: number; amount: number; bySource: { purpose: string | null; payments: number; amount: number }[] };
    paymentProblems?: { kind: ProblemKind; count: number }[];
    latest?: LatestItem[];
}

export interface SummaryStats {
    summary: {
        paid?: number;
        unpaid?: number;
        failed?: number;
        total?: number;
        revenue?: number;
        paidCount?: number;
        unpaidCount?: number;
        totalCount?: number;
        totalAmount?: number;
    };
}

export interface ReferralList {
    referrals: AdminReferral[];
    pagination: Pagination;
    /** Codes per tab. */
    counts: { active: number; inactive: number };
    /** The filtered list, all pages. */
    totals: { clicks: number; tickets: number; paid: number };
}


export type BikeHireStatus = 'PENDING' | 'PAID' | 'COLLECTED' | 'RETURNED';

export interface AdminBikeHire {
    id: string;
    registrationId: string;
    bikeType: string;
    status: BikeHireStatus;
    amount: number;
    /** There is a payment, or a try, to open. */
    hasPayment: boolean;
    createdAt: string;
    registration: {
        firstName: string;
        lastName: string;
        email: string | null;
        phoneNumber: string | null;
        bibNumber: string | null;
        /** The rider's own: a paid hire can belong to an entry that is not paid or was cancelled. */
        status: string;
    };
}

/** GET /admin/bike-hires */
export interface BikeHireList {
    hires: AdminBikeHire[];
    pagination: Pagination;
    /** Hires per status, whatever the tab. */
    counts: Record<string, number>;
}

export interface AdminFeedbackEntry {
    id: string;
    role: string;
    rating: number;
    firstName: string | null;
    lastName: string | null;
    highlights: string | null;
    improvements: string | null;
    /** The ride it is about. */
    eventYear: number | null;
    createdAt: string;
}

export interface FeedbackList {
    entries: AdminFeedbackEntry[];
    pagination: Pagination;
    /** Answers whatever rating is chosen, with their average and how many gave each rating. */
    total: number;
    averageRating: number;
    ratings: { value: string; count: number }[];
    roles: { value: string; count: number }[];
}

export interface CsvRecipient {
    firstName: string;
    lastName?: string;
    email: string;
    phone?: string;
}

/** Who a message goes to and by what, as the server reads it. */
export interface BulkAudience {
    mode: 'sms' | 'email' | 'both';
    targetEntity: 'cyclist' | 'raffle' | 'donor' | 'notify' | 'opening' | 'custom' | 'csv';
    targetStatus?: string;
    /** Riders: the Registrations list's own query. */
    filters?: Record<string, string | number | boolean | null | undefined>;
    customPhones?: string;
    customEmails?: string;
    csvRecipients?: CsvRecipient[];
    /** Riders, ticket buyers or donors of this event only; every year when absent. */
    year?: number;
}

export interface BulkMessage extends BulkAudience {
    message: string;
    subject: string;
}

/** How many a message reaches; the count, the preview and the send answer with the same numbers. */
export interface ReachNumbers {
    /** People who get at least one message. */
    recipientsCount: number;
    smsCount: number;
    emailCount: number;
    chosenCount: number;
    /** Same phone or email as someone already in the list. */
    repeatedCount: number;
    unreachableCount: number;
    /** The first five. */
    unreachable: { id: string; name: string }[];
    noNumberCount: number;
    /** Emails and phone numbers left out because they unsubscribed. */
    optedOutCount?: number;
}

export interface MessagePreview extends ReachNumbers {
    /** Both go back with the real send: what was previewed, and which preview it was. */
    check: string;
    sendId: string;
    sampleRecipients: { id: string; name: string; phone: string | null; email: string | null; subject: string | null; compiledMessage: string }[];
}

export interface SendResult extends ReachNumbers {
    smsStats: { success: number; failed: number };
    emailStats: { success: number; failed: number };
}

export interface SmsBalance {
    credit?: string | number;
    [key: string]: unknown;
}

export type LifecycleState = 'upcoming' | 'open' | 'closed' | 'finished';

/** GET /events/current and each row of GET /admin/events. */
export interface AdminEvent {
    year: number;
    name: string;
    current?: boolean;
    date?: string | null;
    location?: string | null;
    registrationState?: LifecycleState;
    registrationOpen?: boolean;
    registrationOpensAt?: string | null;
    registrationClosesAt?: string | null;
    raffleState?: LifecycleState;
    raffleOpen?: boolean;
    raffleOpensAt?: string | null;
    raffleClosesAt?: string | null;
    feedbackOpen?: boolean;
    feedbackOpensAt?: string | null;
    feedbackClosesAt?: string | null;
    rafflePrice?: number;
    bikeHirePrice?: number;
    bikeStock?: number | null;
    riderCap?: number | null;
    /** Automatic payment and ride reminders. */
    remindersOn?: boolean;
    /** Automatic announcements. Not there: off. */
    announcementsOn?: boolean;
    /** The last change to the event, by anyone. */
    updatedAt?: string;
    pricingCategories?: number;
}

/** Fields PATCH /admin/events/:year accepts. */
export interface EventChanges {
    name?: string;
    date?: string | null;
    location?: string | null;
    registrationOpensAt?: string | null;
    registrationClosesAt?: string | null;
    raffleOpensAt?: string | null;
    raffleClosesAt?: string | null;
    feedbackOpensAt?: string | null;
    feedbackClosesAt?: string | null;
    rafflePrice?: number;
    bikeHirePrice?: number;
    bikeStock?: number | null;
    riderCap?: number | null;
    remindersOn?: boolean;
    announcementsOn?: boolean;
}

/** "Few places left" and "one week left" are one announcement with two texts. */
export type AnnouncementKind = 'opening' | 'fewPlaces' | 'lastWeek' | 'thanks';

export interface AnnouncementItem {
    kind: Exclude<AnnouncementKind, 'lastWeek'>;
    sentAt: string | null;
    /** Who would get it now. */
    emails: number;
    sms: number;
}

/** GET /admin/announcements, 2027 only */
export interface AnnouncementList { on: boolean; items: AnnouncementItem[] }

export interface AnnouncementPreview { subject: string; html: string; sms: string }

/** GET /admin/events/:year/readiness */
export interface EventReadiness {
    ready: boolean;
    checks: { key: string; ok: boolean; message: string }[];
}

export type EventWindow = 'registration' | 'raffle' | 'feedback';

export interface BibJobProgress { pct: number; processed: number; total: number }


/** GET /admin/admins */
export interface AdminAccount {
    id: string;
    email: string;
    name: string;
    role: string;
    areas: string[];
    createdAt: string;
    lastLogin: string | null;
    disabledAt: string | null;
}

export interface AdminInviteRow {
    id: string;
    email: string;
    name: string;
    role: string;
    areas: string[];
    expiresAt: string;
    createdAt: string;
}

/** PATCH /admin/registrations/:id/details (without the reason). */
export interface RiderDetailsEdit {
    firstName?: string;
    lastName?: string;
    email?: string | null;
    phoneNumber?: string | null;
    dob?: string | null;
    gender?: string | null;
    tshirtSize?: string | null;
    emergencyContactName?: string | null;
    emergencyPhone?: string | null;
}

/** GET /admin/registrations/:id/history */
export interface RegistrationHistory {
    entryId: string | null;
    notes: { id: string; note: string; amountKes: number | null; adminEmail: string; createdAt: string; registrationId: string | null }[];
    audit: { id: string; createdAt: string; adminEmail: string; action: string; entityId: string | null; details?: unknown }[];
}

/** GET /admin/registrations */
export interface RegistrationList {
    registrations: AdminRegistration[];
    pagination: Pagination;
    /** Riders per status with every other filter applied. */
    counts?: Record<string, number>;
    /** Of those, not paid for over 7 days. */
    lateCount?: number;
    /** The filtered list, all pages. */
    totals?: { riders: number; paidKes: number; unpaidKes: number };
}

/** GET /admin/registrations/options: riders per option of each filter. */
export type OptionCounts = Record<'circuitId' | 'category' | 'type' | 'isMilitary' | 'place' | 'gender' | 'age' | 'kit' | 'bike', { value: string; count: number }[]>;

/** GET /admin/registrations/counts */
export type RiderCounts = Pick<RegistrationList, 'counts' | 'totals' | 'lateCount'>;

export interface EntryRider {
    id: string;
    firstName: string;
    lastName: string;
    status: string;
    isCaptain: boolean;
    category: string | null;
}

/** A team, a family or one rider: what is registered, paid and cancelled together. */
export interface EntryDetail {
    id: string | null;
    type: string;
    teamName: string | null;
    paidKes: number;
    /** What a payment recorded for this rider has to cover: the whole entry, or with `share` only their part of the team. */
    due?: { amountKes: number; share: boolean } | null;
    riders: EntryRider[];
}

/** GET /admin/registrations/:id */
export interface RiderDetail {
    registration: AdminRegistration;
    entry: EntryDetail;
    /** Every payment and try of the entry, newest first. `riderId`: who it is for, when it is not the whole entry. */
    /** Not there without Money. */
    payments?: { id: string; state: string | null; amountKes: number | null; mpesaReceiptNumber: string | null; createdAt: string; paidFor: PaidFor | null; riderId: string | null }[];
    bikeHire: { id: string; status: string } | null;
    checkIn: { bibGivenAt: string | null; tshirtGivenAt: string | null; bikeGivenAt: string | null } | null;
}

export type CheckInItem = 'bib' | 'tshirt' | 'bike';

export interface CheckInMarks {
    bibGivenAt: string | null;
    bibGivenBy: string | null;
    tshirtGivenAt: string | null;
    tshirtGivenBy: string | null;
    bikeGivenAt: string | null;
    bikeGivenBy: string | null;
}

/** GET /admin/checkin */
export interface CheckInRider {
    id: string;
    /** The team, family or entry the rider belongs to. */
    entryId?: string | null;
    bibNumber: string | null;
    firstName: string;
    lastName: string;
    /** Phone, ID number, T-shirt and bike come only to someone with the area for it. */
    phoneNumber?: string | null;
    idNumber?: string | null;
    circuitId: string;
    category: string | null;
    teamName: string | null;
    tshirtSize?: string | null;
    status: string;
    bikeHire?: { status: string; bikeType: string } | null;
    checkIn: CheckInMarks | null;
}

/** GET /admin/checkin?q= */
export interface CheckInFound {
    riders: CheckInRider[];
    /** How many match; the list holds the first 20. */
    total?: number;
}

/** GET /admin/checkin/entry/:entryId: everyone of an entry who has a place */
export interface DeskEntryRider {
    id: string;
    firstName: string;
    lastName: string;
    bibNumber: string | null;
    tshirtSize: string | null;
    checkIn: CheckInMarks | null;
}

/** GET /admin/payments/riders?q= */
export interface RiderToPay {
    id: string;
    firstName: string;
    lastName: string;
    bibNumber: string | null;
    teamName: string | null;
    status: string;
    /** `share`: only this rider's part of the team's price. Null when nothing is due. */
    due: { amountKes: number; share: boolean } | null;
    /** A hire bike that is paid on its own. */
    bike: { id: string; amountKes: number } | null;
}

/** POST /admin/checkin/entry/:entryId */
export interface EntryGiven {
    given: number;
    already: number;
    checkIns: (CheckInMarks & { registrationId: string })[];
}

/** GET /admin/waitlist: entries that asked for a place once the ride was full, in the order they joined. */
export interface Waitlist {
    entries: {
        id: string;
        position: number;
        riders: number;
        joinedAt: string;
        circuitId: string | null;
        type: string;
        teamName: string | null;
        contact: { firstName: string | null; lastName: string | null; phone: string | null; email: string | null } | null;
    }[];
    /** Riders waiting, over all pages. */
    riders: number;
    pagination: Pagination;
}

/** A message from the website's contact form. */
export interface AdminEnquiry {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    subject: string | null;
    message: string;
    createdAt: string;
    doneAt: string | null;
    doneBy: string | null;
}

/** GET /admin/enquiries */
export interface EnquiryList {
    enquiries: AdminEnquiry[];
    /** Not answered yet, whatever the filters. */
    waiting: number;
    pagination: Pagination;
}

export type SentStatus = 'PENDING' | 'SENDING' | 'SENT' | 'FAILED' | 'SUPPRESSED';

/** One SMS or email the site sent, or tried to. */
export interface SentMessage {
    id: string;
    channel: 'EMAIL' | 'SMS';
    recipient: string;
    template: string;
    status: SentStatus;
    attempts: number;
    lastError: string | null;
    sentAt: string | null;
    createdAt: string;
}

/** GET /admin/notifications */
export interface SentList {
    notifications: SentMessage[];
    total: number;
}
