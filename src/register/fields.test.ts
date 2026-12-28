import { describe, expect, it } from 'vitest';
import type { DraftRider, EventCircuit } from '../publicApi';
import { idNumberOf, isIdNumber, childCategoriesOf, chosenHeader, CIVILIAN, isFamilyChild, EMPTY_RIDER, fieldsOf, hasMilitaryDetails, headerChange, isMilitaryDraft, mpesaPhone, mpesaPhoneProblem, splitName, typesFor } from './fields';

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
        expect(mpesaPhone('712345678')).toBe('254712345678');
        expect(mpesaPhone('110123456')).toBe('254110123456');
    });
    it('takes Safaricom numbers, and ranges not known to be another network', () => {
        for (const p of ['0712345678', '712345678', '254110123456', '0757123456', '0768123456', '0744123456']) expect(mpesaPhoneProblem(p)).toBe('');
        expect(mpesaPhoneProblem('12345')).toMatch(/Enter a Safaricom number/);
    });
    it('refuses Airtel, Telkom, Equitel and Faiba numbers', () => {
        for (const p of ['0733123456', '0100123456', '756123456', '0762123456', '+254780123456', '0770123456', '0763123456', '0747123456']) expect(mpesaPhoneProblem(p)).toMatch(/someone else's/);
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
