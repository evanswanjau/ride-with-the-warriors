import { beforeEach, describe, expect, it, vi } from 'vitest';

const texts: string[] = [];
vi.mock('jspdf', () => ({
    jsPDF: class {
        setFillColor() {} rect() {} setTextColor() {} setFont() {} setFontSize() {} addPage() {} addImage() {} save() {}
        text(t: string) { texts.push(t); }
    },
}));

import { downloadConfirmation } from './confirmation';
import { mainEntry, nextAction } from './EntryCard';
import { entryStatus, entrySubtitle, liveRiders, riderStatus } from './format';
import { teamWithCancelled, testEntry, testRider } from './testEntries';

describe('a cancelled rider on a paid entry', () => {
    const entry = teamWithCancelled();

    it('is cancelled, whatever the entry is', () => {
        expect(riderStatus(entry, entry.riders[1])).toBe('CANCELLED');
        expect(riderStatus(entry, entry.riders[0])).toBe('PAID');
        expect(entryStatus(entry)).toBe('PAID');
    });

    it('is not counted', () => {
        expect(liveRiders(entry).map(r => r.id)).toEqual(['r1']);
        expect(entrySubtitle(entry)).toBe('Recon circuit · Team · 1 rider');
    });

    it('is left out of "Show bibs" and "Pay for bike hire"', () => {
        expect(nextAction(entry).label).toBe('Show bib');
        const bike = { id: 'b1', status: 'PENDING', amount: 1500 };
        expect(nextAction(teamWithCancelled({ riders: [testRider(), testRider({ id: 'r2', status: 'CANCELLED', bikeHire: bike })] })).label).toBe('Show bib');
    });
});

describe('an entry whose riders are all cancelled', () => {
    // A member taken off a team: the account sees only their own row, and the team stays paid.
    const member = testEntry({ role: 'participant', type: 'team', riders: [testRider({ status: 'CANCELLED' })] });

    it('is cancelled, and offers no bib', () => {
        expect(entryStatus(member)).toBe('CANCELLED');
        expect(nextAction(member)).toMatchObject({ label: 'View entry', primary: false });
    });

    it('offers no payment', () => {
        const unpaid = { ...member, status: 'UNPAID', splitStartedAt: '2026-12-10T05:00:00Z' };
        expect(nextAction(unpaid)).toMatchObject({ label: 'View entry', primary: false });
        expect(nextAction({ ...unpaid, role: 'owner' })).toMatchObject({ label: 'View entry', primary: false });
    });

    it('is not the entry with something to do', () => {
        const other = testEntry({ groupId: 'g-2', status: 'UNPAID' });
        expect(mainEntry([member, other], true)).toBe(other);
    });

    it('still lists the riders it had', () => {
        expect(entrySubtitle(member)).toBe('Recon circuit · Team · 1 rider · registered by someone else');
    });
});

describe('the confirmation PDF', () => {
    beforeEach(() => {
        texts.length = 0;
        vi.stubGlobal('document', { querySelector: () => null });
        vi.stubGlobal('CSS', { escape: (s: string) => s });
        return () => vi.unstubAllGlobals();
    });

    it('leaves the cancelled rider and their bib out', async () => {
        await downloadConfirmation(teamWithCancelled());
        expect(texts).toContain('Amina Wanjiru');
        expect(texts).toContain('1001');
        expect(texts.join('\n')).not.toMatch(/Brian|1002/);
        expect(texts.join('\n')).toContain('1 rider');
    });
});
