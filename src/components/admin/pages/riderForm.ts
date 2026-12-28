import type { AdminRegistration, RiderDetailsEdit } from '../../../adminTypes';

export type RiderForm = Record<keyof RiderDetailsEdit, string>;
const FIELDS: (keyof RiderDetailsEdit)[] = ['firstName', 'lastName', 'phoneNumber', 'email', 'dob', 'gender', 'tshirtSize', 'emergencyContactName', 'emergencyPhone'];

export const riderForm = (reg: AdminRegistration): RiderForm => Object.fromEntries(FIELDS.map(k => [k, reg[k] ?? ''])) as RiderForm;

/** Only what was changed goes to the server; an emptied box is sent as "not given". */
export function changedFields(before: RiderForm, now: RiderForm): RiderDetailsEdit {
    return Object.fromEntries(FIELDS.filter(k => now[k].trim() !== before[k].trim()).map(k => [k, now[k].trim() || null]));
}

/** What is wrong with a phone number, or null. Empty is allowed. */
export function phoneMistake(value: string): string | null {
    const digits = value.replace(/\D/g, '');
    if (!value.trim()) return null;
    const local = digits.replace(/^(254|0)/, '');
    if (/[^\d\s+().-]/.test(value) || !/^[17]/.test(local)) return 'Enter a Kenyan number, like 0712 345 678.';
    return local.length < 9 ? 'This number is too short.' : local.length > 9 ? 'This number is too long.' : null;
}

export const reasonMistake = (reason: string) => (reason.trim().length < 3 ? 'Write a short reason.' : null);

/** Mistakes in the boxes that were changed, by box. */
export function riderMistakes(edit: RiderDetailsEdit, today: string): Partial<Record<keyof RiderDetailsEdit, string>> {
    const wrong: Partial<Record<keyof RiderDetailsEdit, string | null>> = {
        firstName: edit.firstName === null ? 'Enter the first name.' : null,
        lastName: edit.lastName === null ? 'Enter the last name.' : null,
        phoneNumber: phoneMistake(edit.phoneNumber ?? ''),
        emergencyPhone: phoneMistake(edit.emergencyPhone ?? ''),
        email: edit.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(edit.email) ? 'This email is not complete.' : null,
        dob: edit.dob && edit.dob > today ? 'This date is in the future.' : null,
    };
    return Object.fromEntries(Object.entries(wrong).filter(([, v]) => v));
}
