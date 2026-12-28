/** Shapes returned by GET /me/history (server/src/routes/me.ts). */
import type { RiderReport } from '../publicApi';

/** Something to pay, with the rider's last "I paid, but got no confirmation" for it. */
interface Payable {
    paymentReport?: RiderReport | null;
}

interface BikeHire extends Payable {
    id: string;
    status: string;
    amount: number;
}

/** `paymentReport` is for this rider's own share. */
export interface Rider extends Payable {
    id: string;
    firstName: string;
    lastName: string;
    category: string | null;
    bibNumber: string | null;
    status: string;
    /** A team paying rider by rider: this rider's share. */
    amountKes?: number | null;
    /** When the captain last sent this rider their own pay link. */
    payLinkSentAt?: string | null;
    isCaptain: boolean;
    /** The saved rider ("My riders") this entry row was made from. */
    riderProfileId?: string | null;
    gender?: string | null;
    dob?: string | null;
    tshirtSize: string | null;
    emergencyContactName?: string | null;
    emergencyPhone?: string | null;
    isMilitary?: boolean | null;
    email?: string | null;
    phoneNumber?: string | null;
    bikeHire: BikeHire | null;
}

export interface Entry extends Payable {
    groupId: string;
    eventYear: number;
    role: 'owner' | 'participant';
    type: 'individual' | 'team' | 'family';
    circuitId: string;
    teamName: string | null;
    status: string;
    paymentRegistrationId: string | null;
    /** The entry's id; matches the open draft's id while it is being registered. */
    registrationGroupId?: string | null;
    totalAmount: number | null;
    /** A team paying rider by rider: set once the captain has sent the riders their links. */
    splitStartedAt?: string | null;
    createdAt: string;
    riders: Rider[];
}

interface RaffleTicket extends Payable {
    id: string;
    ticketNumber: string | null;
    status: string;
    paymentFailed?: boolean;
    createdAt: string;
}

interface Donation extends Payable {
    id: string;
    amount: number;
    status: string;
    createdAt: string;
}

export interface History {
    year: number;
    years: number[];
    registrations: Entry[];
    raffleTickets: RaffleTicket[];
    donations: Donation[];
}
