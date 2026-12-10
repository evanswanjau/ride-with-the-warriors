import { describe, expect, it } from 'vitest';
import type { DraftRider, EventCircuit } from '../publicApi';
import { idNumberOf, isIdNumber, childCategoriesOf, chosenHeader, CIVILIAN, isFamilyChild, EMPTY_RIDER, fieldsOf, hasMilitaryDetails, headerChange, isAwaitingApproval, isMilitaryDraft, isMpesaPhone, mpesaPhone, splitName, typesFor } from './fields';

describe('fieldsOf', () => {
    const form = { ...EMPTY_RIDER, firstName: ' Jane ', lastName: 'Doe', phoneNumber: '0712 345 678', idNumber: '1234567', gender: 'female' };

    it('leaves out empty fields so a draft can be saved half filled in', () => {
        expect(fieldsOf(form, false)).toEqual({ firstName: 'Jane', lastName: 'Doe', phoneNumber: '0712345678', idNumber: '1234567', gender: 'female' });
    });

    it('sends an emptied field as null when editing', () => {
        const out = fieldsOf(form, false, true);
        expect(out.email).toBeNull();
        expect(out.tshirtSize).toBeNull();
        expect(out).not.toHaveProperty('rank');
    });

    it('marks a military rider and uses the service number as the ID', () => {
        const out = fieldsOf({ ...form, service: 'KA', rank: 'Cpl' }, true);
        expect(out).toMatchObject({ isMilitary: true, service: 'KA', rank: 'Cpl', serviceNumber: '1234567', idNumber: '1234567' });
    });
});

describe('splitName', () => {
    it('splits a full name and keeps the family name for one word', () => {
        expect(splitName('Amani Wanjiru Otieno', 'Kamau')).toEqual({ firstName: 'Amani', lastName: 'Wanjiru Otieno' });
        expect(splitName(' Amani ', 'Kamau')).toEqual({ firstName: 'Amani', lastName: 'Kamau' });
    });
});

describe('mpesaPhone', () => {
    it('turns local numbers into 254 numbers', () => {
        expect(mpesaPhone('0712 345 678')).toBe('254712345678');
        expect(mpesaPhone('+254112345678')).toBe('254112345678');
        expect(isMpesaPhone(mpesaPhone('0712345678'))).toBe(true);
        expect(isMpesaPhone(mpesaPhone('12345'))).toBe(false);
    });
});

describe('typesFor', () => {
    const circuit = { entryTypes: ['INDIVIDUAL', 'TEAM', 'FAMILY'] } as EventCircuit;
    it("reads the server's entry types; military entries are never family ones", () => {
        expect(typesFor(circuit, false)).toEqual(['individual', 'team', 'family']);
        expect(typesFor(circuit, true)).toEqual(['individual', 'team']);
        expect(typesFor(undefined, false)).toEqual([]);
    });
});

describe('headerChange', () => {
    it('sends only what changes, with the circuit and type', () => {
        expect(headerChange({ circuitId: 'blitz', type: 'team' }, { hireBike: true }))
            .toEqual({ circuitId: 'blitz', type: 'team', hireBike: true });
    });
});

describe('chosenHeader', () => {
    it('says whether the entry is military, so /register turns a military claim off', () => {
        expect(chosenHeader('recon', 'individual', false)).toEqual({ circuitId: 'recon', type: 'individual', isMilitary: false });
        expect(chosenHeader('recon', 'team', true)).toEqual({ circuitId: 'recon', type: 'team', isMilitary: true });
    });
});

describe('isMilitaryDraft', () => {
    const civilian = { isMilitary: false, rank: null, service: null, serviceNumber: null, unit: null };
    it('spots a declared military entry or a rider with service details', () => {
        expect(isMilitaryDraft({ isMilitary: true, riders: [] })).toBe(true);
        expect(isMilitaryDraft({ isMilitary: false, riders: [{ ...civilian, service: 'KA' }] as DraftRider[] })).toBe(true);
        expect(isMilitaryDraft({ isMilitary: false, riders: [civilian] as DraftRider[] })).toBe(false);
    });
    it('CIVILIAN clears every military detail', () => {
        expect(hasMilitaryDetails({ ...civilian, isMilitary: true, rank: 'Maj', ...CIVILIAN } as DraftRider)).toBe(false);
    });
});

describe('isAwaitingApproval', () => {
    it('spots a military entry waiting for an admin', () => {
        expect(isAwaitingApproval({ military: { status: 'PENDING', note: null } })).toBe(true);
        expect(isAwaitingApproval({ military: { status: 'APPROVED', note: null } })).toBe(false);
        expect(isAwaitingApproval({ military: null })).toBe(false);
        expect(isAwaitingApproval({})).toBe(false);
    });
});

describe('isFamilyChild', () => {
    const list = [
        { type: 'family', familyCategory: 'cubs', categoryName: 'Cubs' }, { type: 'family', familyCategory: 'champs', categoryName: 'Champs' },
        { type: 'family', familyCategory: 'tigers', categoryName: 'Parent' }, { type: 'individual', familyCategory: null, categoryName: 'Individual' },
    ];
    const kids = childCategoriesOf(list);
    const none = { idNumber: null, phoneNumber: null, email: null };

    it("follows the server's category, not a fixed age", () => {
        expect(kids).toEqual(['Cubs', 'Champs']);
        expect(isFamilyChild({ ...none, category: 'Champs' }, kids)).toBe(true);
        expect(isFamilyChild({ ...none, category: 'Parent' }, kids)).toBe(false);
    });

    it('without a category, an adult is the one with ID or contact details', () => {
        expect(isFamilyChild({ ...none, category: null }, kids)).toBe(true);
        expect(isFamilyChild({ ...none, category: null, idNumber: '12345678' }, kids)).toBe(false);
        expect(isFamilyChild({ ...none, category: 'Parent', phoneNumber: '0712345678' }, null)).toBe(false);
    });
});

describe('isIdNumber', () => {
    it('takes a national ID of 4 to 10 digits or a passport of 6 to 12 letters and digits', () => {
        expect(isIdNumber('12345678')).toBe(true);
        expect(isIdNumber('ak 123 456')).toBe(true);
        expect(idNumberOf('ak 123 456')).toBe('AK123456');
        expect(isIdNumber('123')).toBe(false);
        expect(isIdNumber('AB12')).toBe(false);
        expect(isIdNumber('A1234567890123')).toBe(false);
        expect(isIdNumber('AK-123456')).toBe(false);
    });
});
