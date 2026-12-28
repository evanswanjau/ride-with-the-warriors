/** Made-up riders and entries for the account's unit tests. */
import { NEXT_EVENT } from './event';
import type { Entry, Rider } from './types';

export const testRider = (over: Partial<Rider> = {}): Rider => ({
    id: 'r1', firstName: 'Amina', lastName: 'Wanjiru', category: 'Individual', bibNumber: '1001',
    status: 'PAID', isCaptain: false, tshirtSize: 'M', bikeHire: null, ...over,
});

export const testEntry = (over: Partial<Entry> = {}): Entry => ({
    groupId: 'g-1', eventYear: NEXT_EVENT.year, role: 'owner', type: 'individual', circuitId: 'recon',
    teamName: null, status: 'PAID', paymentRegistrationId: 'r1', totalAmount: 3500,
    createdAt: '2026-06-01T09:00:00Z', riders: [testRider()], ...over,
});

/** A paid team of two riders, of whom Brian was cancelled. The server keeps his row and his bib. */
export const teamWithCancelled = (over: Partial<Entry> = {}): Entry => testEntry({
    type: 'team', teamName: 'Rift Riders', registrationGroupId: 'grp-1',
    riders: [testRider(), testRider({ id: 'r2', firstName: 'Brian', lastName: 'Otieno', bibNumber: '1002', status: 'CANCELLED' })],
    ...over,
});
