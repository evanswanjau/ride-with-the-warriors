/** Choices and small conversions shared by the registration screens. */
import type { Draft, DraftHeader, DraftRider, EntryType, EventCircuit, Gender, RiderFields, SavedRider } from '../publicApi';

/** Cycling kit sizes, as in 2026. */
export const TSHIRT_SIZES = [['S', 'Small (S)'], ['M', 'Medium (M)'], ['L', 'Large (L)'], ['XL', 'Extra Large (XL)'], ['XXL', 'Double XL (XXL)']] as const;
export const CHILD_TSHIRT_SIZES = [['XS', 'Youth XS'], ['S', 'Youth S'], ['M', 'Youth M'], ['L', 'Youth L'], ['XL', 'Youth XL'], ['S_ADULT', 'Adult S'], ['M_ADULT', 'Adult M']] as const;
export const GENDERS = [['male', 'Male'], ['female', 'Female']] as const;
export const SERVICES = [['KA', 'Kenya Army (KA)'], ['KAF', 'Kenya Air Force (KAF)'], ['KN', 'Kenya Navy (KN)']] as const;
export const RANKS = ['Gen', 'Lt Gen', 'Maj Gen', 'Brig', 'Col', 'Lt Col', 'Maj', 'Capt', 'Lt', '2Lt', 'WOI', 'WOII', 'Ssgt', 'Sgt', 'Cpl', 'Pte'].map(r => [r, r] as const);
export const RELATIONSHIPS = [['parent', 'Parent'], ['legal_guardian', 'Legal Guardian'], ['other', 'Other']] as const;

/** Form values: every field a string, empty when not filled in. */
export type RiderForm = Record<'firstName' | 'lastName' | 'dob' | 'gender' | 'idNumber' | 'email' | 'phoneNumber' | 'tshirtSize'
    | 'emergencyContactName' | 'emergencyPhone' | 'rank' | 'service' | 'unit', string>;

export const EMPTY_RIDER: RiderForm = {
    firstName: '', lastName: '', dob: '', gender: '', idNumber: '', email: '', phoneNumber: '', tshirtSize: '',
    emergencyContactName: '', emergencyPhone: '', rank: '', service: '', unit: '',
};

/** A rider (on the entry, or saved) as form values. */
export function formOf(r: DraftRider | SavedRider): RiderForm {
    const out = { ...EMPTY_RIDER };
    for (const k of Object.keys(out) as (keyof RiderForm)[]) out[k] = (r[k] as string | null | undefined) ?? '';
    out.dob = out.dob.slice(0, 10);
    return out;
}

/**
 * What to send: empty fields are left out (a draft may be saved half filled in), except when
 * editing, where an emptied field is sent as null. A military rider's service number is their ID.
 */
export function fieldsOf(form: RiderForm, military: boolean, editing = false): RiderFields {
    const out: RiderFields = { firstName: form.firstName.trim(), lastName: form.lastName.trim() };
    const set = <K extends keyof RiderFields>(k: K, v: RiderFields[K] | '') => {
        if (v !== '' || editing) out[k] = (v === '' ? null : v) as RiderFields[K];
    };
    set('dob', form.dob);
    set('gender', form.gender as Gender | '');
    set('idNumber', form.idNumber.trim());
    set('email', form.email.trim());
    set('phoneNumber', form.phoneNumber.replace(/\s+/g, ''));
    set('tshirtSize', form.tshirtSize);
    set('emergencyContactName', form.emergencyContactName.trim());
    set('emergencyPhone', form.emergencyPhone.replace(/\s+/g, ''));
    if (military) {
        out.isMilitary = true;
        set('rank', form.rank);
        set('service', form.service);
        set('unit', form.unit.trim());
        set('serviceNumber', form.idNumber.trim());
    }
    return out;
}

/** "Jane Wanjiru Doe" → Jane / Wanjiru Doe. One word takes the family name given. */
export function splitName(full: string, familyName: string): { firstName: string; lastName: string } {
    const [first = '', ...rest] = full.trim().split(/\s+/);
    return { firstName: first, lastName: rest.join(' ') || familyName };
}

/** M-Pesa wants 2547XXXXXXXX. */
export function mpesaPhone(raw: string): string {
    let p = raw.trim().replace(/\s+/g, '');
    if (p.startsWith('+')) p = p.slice(1);
    if (/^0[17]/.test(p)) p = `254${p.slice(1)}`;
    return p;
}

export const isMpesaPhone = (p: string) => /^254[17]\d{8}$/.test(p);

export const fullName = (r: { firstName: string | null; lastName: string | null }) => `${r.firstName ?? ''} ${r.lastName ?? ''}`.trim();

export const kes = (n: number) => `KES ${n.toLocaleString('en-KE')}`;

/** A header change that keeps the rest: the server clears a team name it is not sent. */
export const headerOf = (d: Pick<Draft, 'circuitId' | 'type' | 'teamName'>, changes: Partial<DraftHeader> = {}): DraftHeader =>
    ({ circuitId: d.circuitId, type: d.type, teamName: d.teamName, ...changes });

/** Entry types a circuit takes in this flow; a military entry is never a family one (as in 2026). */
export function typesFor(circuit: EventCircuit | undefined, military: boolean): EntryType[] {
    return (circuit?.entryTypes ?? []).map(t => t.toLowerCase() as EntryType).filter(t => !(military && t === 'family'));
}

/**
 * Military entries are to be approved by an admin (Evans' decision, Dec 2026). The server piece
 * is being built: once it lands, a confirmed military entry comes back in one of these statuses
 * until an admin approves it. Align this list with the server's status name when it lands.
 */
export const AWAITING_APPROVAL = ['PENDING_APPROVAL', 'AWAITING_APPROVAL'];
export const isAwaitingApproval = (status: string | null | undefined) => !!status && AWAITING_APPROVAL.includes(status.toUpperCase());
