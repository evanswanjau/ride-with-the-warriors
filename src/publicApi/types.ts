/** Where registration (or the raffle) stands, as the public pages show it (docs/EVENT_LIFECYCLE_PLAN.md). */
export type LifecycleState = 'upcoming' | 'open' | 'closed' | 'finished';

export interface EventCircuit {
    id: string;
    title: string;
    subtitle: string | null;
    description: string | null;
    icon: string | null;
    distanceKm: number;
    startTime: string;
    isCompetitive: boolean;
    entryTypes: ('INDIVIDUAL' | 'TEAM' | 'FAMILY')[];
    teamMinMembers: number | null;
    teamMaxMembers: number | null;
    teamRequiresFemale: boolean;
    sortOrder: number;
}

/** GET /events/current. Dates are ISO strings; `date` is the ride day, "YYYY-MM-DD". */
export interface PublicEvent {
    year: number;
    name: string;
    date: string | null;
    location: string | null;
    registrationOpen: boolean;
    registrationOpensAt: string | null;
    registrationClosesAt: string | null;
    raffleOpen: boolean;
    raffleOpensAt: string | null;
    raffleClosesAt: string | null;
    rafflePrice: number;
    bikeHirePrice: number;
    bikeStock: number | null;
    bikesLeft: number | null;
    registrationState: LifecycleState;
    raffleState: LifecycleState;
    riderCap: number | null;
    /** Places left under the rider cap; null when there is no cap. */
    ridersLeft?: number | null;
    feedbackOpen: boolean;
    circuits: EventCircuit[];
}

export interface Enquiry {
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
}

export interface FeedbackForm {
    role: 'CYCLIST' | 'ATTENDEE' | 'SPONSOR' | 'ORGANISER';
    rating: number;
    firstName?: string;
    lastName?: string;
    highlights?: string;
    improvements?: string;
    notifyEmail?: string;
}

export interface HostedPhoto {
    eventYear: number;
    album: string;
    publicId: string;
    caption: string | null;
}

/** The rider's last "I paid, but got no confirmation" for something not paid yet: being checked, or turned down with a reason. */
export interface RiderReport {
    status: 'OPEN' | 'REJECTED';
    reason: string | null;
    createdAt: string;
}

/** What the rider says they paid for. In a team paying rider by rider, `registrationId` is that rider's share. */
export type ReportItem = { registrationId: string } | { payToken: string } | { raffleTicketIds: string[] } | { donationId: string; donationToken?: string } | { bikeHireId: string };

/** GET /raffle/:id, the part the payment and success pages use. */
export interface RaffleTicketStatus {
    ticketNumber?: string | null;
    status?: string;
    paymentFailed?: boolean;
    failureReason?: string | null;
    paymentReport?: RiderReport | null;
}

export interface Donation {
    /** PENDING, PAID or FAILED. */
    status: string;
    failureReason?: string | null;
    paymentReport?: RiderReport | null;
}
