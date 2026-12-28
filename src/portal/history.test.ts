import { describe, expect, it } from 'vitest';
import { entryPath, hasNextYear, nextAction, registerAgainPath, type OpenDraft } from './EntryCard';
import { NEXT_EVENT, isPastYear } from './event';
import { riderStatus, yearFromParam } from './format';
import type { Entry, History, Rider } from './types';

const rider = (over: Partial<Rider> = {}): Rider => ({
    id: 'r1', firstName: 'Amina', lastName: 'Wanjiru', category: 'Individual', bibNumber: '1001',
    status: 'PAID', isCaptain: false, tshirtSize: 'M', bikeHire: null, ...over,
});

const entry = (over: Partial<Entry> = {}): Entry => ({
    groupId: 'g-1', eventYear: NEXT_EVENT.year, role: 'owner', type: 'individual', circuitId: 'recon',
    teamName: null, status: 'PAID', paymentRegistrationId: 'r1', totalAmount: 3500,
    createdAt: '2026-06-01T09:00:00Z', riders: [rider()], ...over,
});

const PAST = NEXT_EVENT.year - 1;

describe('past years are read-only', () => {
    it('only years before the next ride are past', () => {
        expect(isPastYear(PAST)).toBe(true);
        expect(isPastYear(NEXT_EVENT.year)).toBe(false);
    });

    it('a past unpaid entry offers no payment', () => {
        const next = nextAction(entry({ eventYear: PAST, status: 'UNPAID' }));
        expect(next.to).not.toMatch(/^\/payment/);
        expect(next.label).toBe(`Register for ${NEXT_EVENT.year}`);
    });

    it('a past entry with an unpaid bike offers no bike payment', () => {
        const next = nextAction(entry({ eventYear: PAST, riders: [rider({ bikeHire: { id: 'b1', status: 'PENDING', amount: 1500 } })] }));
        expect(next.label).not.toMatch(/bike/i);
    });

    it('a past entry points to registering for the next ride, with the entry to copy from', () => {
        const e = entry({ eventYear: PAST, groupId: 'grp 1' });
        expect(nextAction(e)).toMatchObject({ label: `Register for ${NEXT_EVENT.year}`, to: registerAgainPath(e), primary: true });
        expect(registerAgainPath(e)).toBe('/register?from=grp%201');
    });

    it('once registered for the next ride, a past entry just opens', () => {
        const e = entry({ eventYear: PAST });
        expect(nextAction(e, true)).toMatchObject({ label: 'View entry', to: entryPath(e), primary: false });
    });

    it('the next ride still asks for payment', () => {
        expect(nextAction(entry({ status: 'UNPAID' })).to).toBe('/payment/r1');
    });
});

describe('years in links', () => {
    it('entry links carry the entry year', () => {
        expect(entryPath(entry({ eventYear: 2026 }))).toBe('/account/entries/g-1?year=2026');
    });

    it('reads ?year= only when it is a plausible year', () => {
        expect(yearFromParam('2026')).toBe(2026);
        expect(yearFromParam(null)).toBeNull();
        expect(yearFromParam('abc')).toBeNull();
        expect(yearFromParam('26')).toBeNull();
        expect(yearFromParam('2026.5')).toBeNull();
    });

    it('knows whether the account already has the next ride', () => {
        const of = (year: number, years: number[], registrations: Entry[] = []): History => ({ year, years, registrations, raffleTickets: [], donations: [] });
        const both = [NEXT_EVENT.year, PAST];
        const past = of(PAST, both, [entry({ eventYear: PAST })]);
        const next = (...entries: Entry[]) => of(NEXT_EVENT.year, both, entries);

        expect(hasNextYear(of(PAST, [PAST]), null)).toBe(false);
        expect(hasNextYear(past, next(entry()))).toBe(true);
        expect(hasNextYear(past, next(entry({ status: 'UNPAID' })))).toBe(true);
        expect(hasNextYear(next(entry()), null)).toBe(true);
        // The server lists the year for a cancelled entry, a raffle ticket or a donation too.
        expect(hasNextYear(past, next())).toBe(false);
        expect(hasNextYear(past, next(entry({ status: 'CANCELLED' })))).toBe(false);
        expect(hasNextYear(past, next(entry({ riders: [rider({ status: 'CANCELLED' })] })))).toBe(false);
        expect(hasNextYear(past, next(entry({ status: 'CANCELLED' }), entry({ groupId: 'g-2' })))).toBe(true);
        // Not known yet: no offer to register twice.
        expect(hasNextYear(past, null)).toBe(true);
        expect(hasNextYear(null, null)).toBe(false);
    });
});

describe('an open draft is settled on its review step, not the payment page', () => {
    const unpaid = entry({ status: 'UNPAID', registrationGroupId: 'd-1', totalAmount: 0 });
    const draft = (over: Partial<OpenDraft> = {}): OpenDraft => ({ id: 'd-1', ready: true, isMilitary: true, pricing: { currency: 'KES', totalAmount: 0, lineItems: [] }, riders: [], ...over });

    it('a military entry (nothing to pay) is confirmed there', () => {
        expect(nextAction(unpaid, false, draft())).toMatchObject({ label: 'Confirm entry', to: '/military/register/review', primary: true });
    });

    it('a team entry with open invites is finished there', () => {
        const team = entry({ status: 'UNPAID', registrationGroupId: 'd-1', type: 'team', totalAmount: 14000 });
        const open = draft({ ready: false, isMilitary: false, pricing: { currency: 'KES', totalAmount: 14000, lineItems: [] } });
        expect(nextAction(team, false, open)).toMatchObject({ label: 'Finish your entry', to: '/register/review' });
    });

    it('a ready entry with a price is paid as before', () => {
        const priced = entry({ status: 'UNPAID', registrationGroupId: 'd-1' });
        expect(nextAction(priced, false, draft({ isMilitary: false, pricing: { currency: 'KES', totalAmount: 3500, lineItems: [] } })).to).toBe('/payment/r1');
        expect(nextAction(priced, false, null).to).toBe('/payment/r1');
        expect(nextAction(entry({ status: 'UNPAID', registrationGroupId: 'other' }), false, draft()).to).toBe('/payment/r1');
    });
});

describe('a team whose riders pay for themselves', () => {
    const team = entry({ type: 'team', status: 'UNPAID', registrationGroupId: 'd1' });
    const started = { ...team, splitStartedAt: '2026-12-10T05:00:00Z' };

    it('before the links are sent, the captain sends them from the review step', () => {
        const draft: OpenDraft = { id: 'd1', ready: true, isMilitary: false, payMode: 'EACH', pricing: { currency: 'KES', totalAmount: 9000, lineItems: [] }, riders: [] };
        expect(nextAction(team, false, draft)).toMatchObject({ label: 'Send payment links', to: '/register/review' });
        expect(nextAction(team, false, { ...draft, payMode: 'CAPTAIN' }).to).toBe('/payment/r1');
    });

    it('once sent, the captain sees who has paid and a member pays their own share', () => {
        expect(nextAction(started)).toMatchObject({ label: 'See who has paid', to: entryPath(started) });
        expect(nextAction({ ...started, role: 'participant', riders: [rider({ id: 'r7', status: 'UNPAID' })] })).toMatchObject({ label: 'Pay your share', to: '/payment/r7' });
    });

    it("a rider's status is their own", () => {
        expect(riderStatus(started, rider({ status: 'PAID' }))).toBe('PAID');
        expect(riderStatus(team, rider({ status: 'PAID' }))).toBe('UNPAID');
    });
});
