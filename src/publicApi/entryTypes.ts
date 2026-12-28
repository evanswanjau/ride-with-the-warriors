/**
 * Shapes of the saved-draft registration API (server routes/entries.ts, invites.ts, payLinks.ts,
 * meRiders.ts). The server works out categories, prices and what is still missing; the screens
 * only show them.
 */
import type { RiderReport } from './types';

export type EntryType = 'individual' | 'team' | 'family';
/** Team entries: the captain pays for everyone, or each rider pays their own share. */
type PayMode = 'CAPTAIN' | 'EACH';
export type Gender = 'male' | 'female';

/** A rider's own details, as sent when adding or changing a rider. */
export interface RiderFields {
    firstName: string;
    lastName: string;
    dob?: string | null;
    gender?: Gender | null;
    idNumber?: string | null;
    email?: string | null;
    phoneNumber?: string | null;
    tshirtSize?: string | null;
    emergencyContactName?: string | null;
    emergencyPhone?: string | null;
    isMilitary?: boolean;
    rank?: string | null;
    service?: string | null;
    serviceNumber?: string | null;
    unit?: string | null;
}

export interface DraftRider extends Required<Omit<RiderFields, 'gender'>> {
    id: string;
    position: number | null;
    riderProfileId: string | null;
    gender: Gender | null;
    /** Age on ride day, from the date of birth; null without one. */
    ageOnRideDay: number | null;
    isCaptain: boolean;
    /** Worked out by the server from age on ride day (Cubs, Champs, Parent, ...). */
    category: string | null;
    amount: number;
    bibNumber: string | null;
}

type MissingCode =
    | 'NO_RIDERS' | 'TOO_MANY_RIDERS' | 'MISSING_FIELD' | 'MISSING_TEAM_NAME' | 'TEAM_RULES'
    | 'TOO_YOUNG' | 'AGE_NOT_IN_FAMILY_RANGE' | 'ALREADY_REGISTERED' | 'CIRCUIT' | 'NOT_PRICED'
    | 'MISSING_GUARDIAN_PHONE' | 'MISSING_RELATIONSHIP' | 'INVITE_PENDING';

/** One thing the entry still needs, in words the rider can act on ("Add Jane's ID number."). */
export interface Missing {
    code: MissingCode;
    message: string;
    riderId?: string;
    field?: string;
    inviteId?: string;
}

export interface TeamInvite {
    id: string;
    firstName: string | null;
    lastName: string | null;
    phone: string | null;
    email: string | null;
    status: string;
    riderId: string | null;
    sentAt: string | null;
    sendCount: number;
    joined: boolean;
}

interface Guardian {
    name: string;
    relationship: string | null;
    phone: string | null;
}

/** An entry as the server shows it: the account's draft, or one of its entries. */
export interface Draft {
    id: string;
    code: string | null;
    eventYear: number;
    isDraft: boolean;
    status: string;
    circuitId: string;
    type: EntryType;
    teamName: string | null;
    hireBike: boolean;
    isMilitary: boolean;
    payMode?: PayMode;
    guardian: Guardian | null;
    invites: TeamInvite[];
    waitlist: { position: number; riders: number; joinedAt: string } | null;
    paymentFailed: boolean;
    paymentFailureReason: string | null;
    pricing: { currency: string; totalAmount: number; lineItems: unknown[] } | null;
    riders: DraftRider[];
    ready: boolean;
    missing: Missing[];
}

export interface DraftHeader {
    circuitId: string;
    type: EntryType;
    teamName?: string | null;
    hireBike?: boolean;
    isMilitary?: boolean;
    payMode?: PayMode;
    guardian?: { relationship?: string | null; phone?: string | null };
}

export interface InviteMember {
    firstName?: string | null;
    lastName?: string | null;
    phone?: string | null;
    email?: string | null;
}

/** A saved rider ("My riders"), reused from year to year. */
export interface SavedRider extends Required<Omit<RiderFields, 'gender'>> {
    id: string;
    gender: Gender | null;
    idNumberLocked: boolean;
    isOwnAccount: boolean;
    archived: boolean;
    entries: { eventYear: number; circuitId: string | null; category: string | null; status: string; bibNumber: string | null }[];
}

/** GET /invites/:token: what a team invite is for (no login needed). */
export interface InviteInfo {
    status: 'open' | 'joined' | 'closed';
    firstName: string | null;
    lastName: string | null;
    teamName: string | null;
    captainFirstName: string | null;
    circuitId: string;
    circuitTitle: string | null;
    eventYear: number;
    eventName: string;
    rideDate: string | null;
}

/** GET /pay/:token: the pay-later page (no login needed). */
export interface PayLinkEntry {
    status: string;
    eventYear: number;
    eventName: string;
    circuitId: string;
    type: EntryType;
    teamName: string | null;
    amount: number;
    /** One team rider's own share (a team paying rider by rider). */
    share?: boolean;
    currency: string;
    paymentFailed: boolean;
    paymentFailureReason: string | null;
    paymentReport?: RiderReport | null;
    riders: { firstName: string; category: string | null; bibNumber: string | null }[];
}

/** GET /registrations/:id: an entry seen through one of its rider rows (payment and success pages). */
export interface RegistrationView {
    id: string;
    status: string;
    bibNumber: string | null;
    type: EntryType;
    circuitId: string;
    phoneNumber: string | null;
    riders: { id: string; firstName: string; lastName: string; category: string | null; bibNumber: string | null; isCaptain: boolean }[];
    payMode?: PayMode;
    /** A team paying rider by rider: this rider's share only. */
    pricing: { totalAmount: number };
    paymentReport?: RiderReport | null;
    payload: { teamDetails?: { teamName: string | null }; paymentFailed?: boolean; paymentFailureReason?: string | null };
}

/** The part of GET /me/history the registration screens use. */
export interface PastEntry {
    groupId: string;
    eventYear: number;
    role: 'owner' | 'participant';
    type: EntryType;
    circuitId: string;
    teamName: string | null;
    status: string;
}

