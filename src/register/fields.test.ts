import { describe, expect, it } from 'vitest';
import type { EventCircuit } from '../publicApi';
import { EMPTY_RIDER, fieldsOf, headerOf, isAwaitingApproval, isMpesaPhone, mpesaPhone, splitName, typesFor } from './fields';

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

describe('headerOf', () => {
    it('keeps the team name when changing something else', () => {
        expect(headerOf({ circuitId: 'blitz', type: 'team', teamName: 'Rift Riders' }, { hireBike: true }))
            .toEqual({ circuitId: 'blitz', type: 'team', teamName: 'Rift Riders', hireBike: true });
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
