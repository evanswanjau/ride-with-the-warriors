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
    set('idNumber', idNumberOf(form.idNumber));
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

/** M-Pesa wants 2547XXXXXXXX (or 2541XXXXXXXX): takes 07…, 7…, 254… and +254…. */
export function mpesaPhone(raw: string): string {
    let p = raw.trim().replace(/\s+/g, '');
    if (p.startsWith('+')) p = p.slice(1);
    if (/^0[17]/.test(p)) p = `254${p.slice(1)}`;
    else if (/^[17]\d{8}$/.test(p)) p = `254${p}`;
    return p;
}

/**
 * Ranges of Kenya's other networks, which cannot take an M-Pesa prompt: Airtel 100-106, 730-739,
 * 750-756, 762, 780-789; Telkom 770-779; Equitel (Finserve) 124, 763-766; Faiba (Jamii) 747.
 * Source: the Communications Authority of Kenya's numbering plan as published by the ITU
 * (notice of 14 October 2020, https://www.itu.int/oth/T0202000070), compared with public prefix
 * lists on 20 December 2026. A range that is new, unclear or held by anyone else is let through,
 * so that no Safaricom customer is turned away.
 */
const OTHER_NETWORK = /^254(?:10[0-6]|124|73\d|747|75[0-6]|76[2-6]|77\d|78\d)/;

/** What is wrong with a number that is to get an M-Pesa prompt; '' when it can be used. */
export function mpesaPhoneProblem(raw: string): string {
    const p = mpesaPhone(raw);
    if (!/^254[17]\d{8}$/.test(p)) return 'Enter a Safaricom number, e.g. 0712345678 or 254712345678.';
    return OTHER_NETWORK.test(p) ? "M-Pesa needs a Safaricom number. You can use someone else's." : '';
}

/** The server's rule for a rider's phone: 07…, 01…, 254… or +254…, spaces allowed. */
export const isKenyanPhone = (raw: string) => /^(?:254|\+254|0)?(7|1)\d{8}$/.test(raw.replace(/\s+/g, ''));

export const PHONE_HINT = 'Enter a Kenyan phone number, e.g. 0712 345 678.';

export const fullName = (r: { firstName: string | null; lastName: string | null }) => `${r.firstName ?? ''} ${r.lastName ?? ''}`.trim();

export const kes = (n: number) => `KES ${n.toLocaleString('en-KE')}`;

/**
 * A header change: only the fields it changes, with the circuit and type the server always
 * needs. The server keeps any other field left out (null clears it).
 */
export const headerChange = (d: Pick<Draft, 'circuitId' | 'type'>, changes: Omit<DraftHeader, 'circuitId' | 'type'>): DraftHeader =>
    ({ circuitId: d.circuitId, type: d.type, ...changes });

/** The circuit and entry type chosen, and whether it is a military entry: false on /register turns a military claim off. */
export const chosenHeader = (circuitId: string, type: EntryType, military: boolean): DraftHeader => ({ circuitId, type, isMilitary: military });

/** A rider's military details cleared, for an entry turned into a civilian one. */
export const CIVILIAN: Partial<RiderFields> = { isMilitary: false, rank: null, service: null, serviceNumber: null, unit: null };

export const hasMilitaryDetails = (r: Pick<DraftRider, 'isMilitary' | 'rank' | 'service' | 'serviceNumber' | 'unit'>) =>
    r.isMilitary || !!(r.rank || r.service || r.serviceNumber || r.unit);

/** A military entry (declared, or a rider with a rank or service) opened at /register. */
export const isMilitaryDraft = (d: Pick<Draft, 'isMilitary' | 'riders'>) => d.isMilitary || d.riders.some(hasMilitaryDetails);

/** Entry types a circuit takes in this flow; a military entry is never a family one (as in 2026). */
export function typesFor(circuit: EventCircuit | undefined, military: boolean): EntryType[] {
    return (circuit?.entryTypes ?? []).map(t => t.toLowerCase() as EntryType).filter(t => !(military && t === 'family'));
}


/** The family circuit's children's categories (Cubs, Champs) from the event's price list; the guardian's key is "tigers". */
export const childCategoriesOf = (list: { type: string; familyCategory?: string | null; categoryName: string }[]) =>
    list.filter(c => c.type === 'family' && c.familyCategory && c.familyCategory !== 'tigers').map(c => c.categoryName);

/**
 * A family entry's child: the server puts them in a children's category by age on ride day.
 * Without a category yet (no date of birth), or before the price list is in, a rider with an
 * adult's details (ID number, phone or email: the adult form) is an adult, anyone else a child.
 */
export function isFamilyChild(r: Pick<DraftRider, 'category' | 'idNumber' | 'phoneNumber' | 'email'>, childCategories: string[] | null): boolean {
    if (r.category && childCategories) return childCategories.includes(r.category);
    return !(r.idNumber || r.phoneNumber || r.email);
}

/** An ID as sent: no spaces, passport letters in capitals. */
export const idNumberOf = (raw: string) => raw.replace(/\s+/g, '').toUpperCase();

export const ID_LABEL = 'National ID or passport number';

/** The server's rule: a national ID of 4 to 10 digits, or a passport of 6 to 12 letters and digits. */
export const isIdNumber = (raw: string) => /^\d{4,10}$/.test(idNumberOf(raw)) || /^[A-Z0-9]{6,12}$/.test(idNumberOf(raw));

export const ID_HINT = 'Enter a national ID number (4 to 10 digits) or a passport number (6 to 12 letters and digits).';
