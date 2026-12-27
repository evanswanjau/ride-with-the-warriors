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

export interface AdminPayment {
    id: string;
    amount: number;
    status: string;
    phone?: string | null;
    mpesaReceiptNumber?: string | null;
    transactionDate?: string | null;
    createdAt: string;
    registrationId?: string | null;
    bikeHireId?: string | null;
    donationId?: string | null;
    raffleTicketIds?: string[] | null;
    ticketNumbers?: string[] | null;
    bibNumber?: string | null;
    /** Only with ?problem=: who it is and what went wrong, in plain words. */
    problem?: { name: string | null; reason: string | null };
}

export type ProblemKind = 'FLAGGED' | 'FAILED' | 'EXPIRED';

/** A payment that still needs attention (server/src/services/paymentProblems.ts). */
export interface PaymentProblem {
    id: string;
    kind: ProblemKind;
    name: string | null;
    phone: string | null;
    amount: number;
    reason: string;
    purpose: string | null;
    registrationId: string | null;
    createdAt: string;
}

/** A new entry or a received payment, for the Overview. */
export interface LatestItem {
    kind: 'ENTRY' | 'PAYMENT';
    name: string | null;
    riders: number | null;
    circuit: string | null;
    amount: number | null;
    purpose: string | null;
    registrationId: string | null;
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
    status: string;
    createdAt: string;
}

export interface AdminDonation {
    id: string;
    name?: string | null;
    email?: string | null;
    phone?: string | null;
    amount: number;
    mpesaCode?: string | null;
    status: string;
    createdAt: string;
}

export interface AdminReferral {
    id: string;
    code: string;
    influencerName: string;
    influencerEmail?: string | null;
    influencerPhone?: string | null;
    isActive: boolean;
    clicks?: number;
    totalTickets?: number;
    paidTickets?: number;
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
        registrations?: { total?: number; paid?: number; unpaid?: number; cancelled?: number; complimentary?: number };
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
    circuits?: { id: string; title: string; distanceKm: number | null; riders: number; revenue: number }[];
    money?: { payments: number; amount: number; bySource: { purpose: string | null; payments: number; amount: number }[] };
    paymentProblems?: { kind: ProblemKind; count: number; rows: PaymentProblem[] }[];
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

export interface ReferralsStats {
    activeReferrals?: number;
    totalClicks?: number;
    totalPaidReferred?: number;
    totalReferrals?: number;
}


export interface AdminBikeHire {
    id: string;
    registrationId: string;
    bikeType: string;
    status: 'PENDING' | 'PAID' | 'COLLECTED' | 'RETURNED';
    amount: number;
    createdAt: string;
    registration: {
        firstName: string;
        lastName: string;
        email: string;
        phoneNumber: string;
        type: string;
    };
}

export interface AdminFeedbackEntry {
    id: string;
    role: string;
    rating: number;
    firstName: string | null;
    lastName: string | null;
    highlights: string | null;
    improvements: string | null;
    createdAt: string;
}

export interface CsvRecipient {
    firstName: string;
    lastName?: string;
    email: string;
    phone?: string;
}

export interface BulkSendPayload {
    mode: 'sms' | 'email' | 'both';
    targetEntity: 'cyclist' | 'raffle' | 'donor' | 'custom' | 'csv';
    targetStatus: 'all' | 'paid' | 'unpaid';
    customPhones: string;
    customEmails: string;
    csvRecipients?: CsvRecipient[];
    message: string;
    subject: string;
    testMode: boolean;
    /** Riders, ticket buyers or donors of this event only; every year when absent. */
    year?: number;
}

interface CommsStats { success?: number; failed?: number; [key: string]: unknown }

export interface CommsPreview {
    recipientsCount?: number;
    sampleRecipients?: { name?: string; contact?: string; compiledMessage?: string }[];
    smsStats?: CommsStats;
    emailStats?: CommsStats;
    [key: string]: unknown;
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
    registrationOpensAt?: string | null;
    registrationClosesAt?: string | null;
    raffleState?: LifecycleState;
    raffleOpensAt?: string | null;
    raffleClosesAt?: string | null;
    feedbackOpen?: boolean;
    feedbackOpensAt?: string | null;
    feedbackClosesAt?: string | null;
    rafflePrice?: number;
    bikeHirePrice?: number;
    bikeStock?: number | null;
    riderCap?: number | null;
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
}

export type EventWindow = 'registration' | 'raffle' | 'feedback';

export interface BibJobProgress { pct: number; processed: number; total: number }


/** GET /admin/admins */
export interface AdminAccount {
    id: string;
    email: string;
    name: string;
    role: string;
    createdAt: string;
    lastLogin: string | null;
    disabledAt: string | null;
}

export interface AdminInviteRow {
    id: string;
    email: string;
    name: string;
    role: string;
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
    tshirtSize?: string | null;
    emergencyContactName?: string | null;
    emergencyPhone?: string | null;
}

/** GET /admin/registrations/:id/history */
export interface RegistrationHistory {
    entryId: string | null;
    notes: { id: string; note: string; amountKes: number | null; adminEmail: string; createdAt: string; registrationId: string | null }[];
    audit: { id: string; createdAt: string; adminEmail: string; action: string; entityId: string | null }[];
}

/** A military entry (free when declared), as the admin's read-only list shows it. */
export interface MilitaryEntry {
    id: string;
    type: string;
    circuitId: string;
    teamName: string | null;
    status: string;
    totalAmount: number | string | null;
    createdAt: string;
    isMilitary: boolean;
    riders: { id: string; firstName: string; lastName: string; status: string; bibNumber: string | null; isMilitary: boolean; service: string | null; rank: string | null; serviceNumber: string | null; unit: string | null }[];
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
    bibNumber: string | null;
    firstName: string;
    lastName: string;
    phoneNumber: string | null;
    circuitId: string;
    category: string | null;
    teamName: string | null;
    tshirtSize: string | null;
    status: string;
    bikeHire: { status: string; bikeType: string } | null;
    checkIn: CheckInMarks | null;
}
