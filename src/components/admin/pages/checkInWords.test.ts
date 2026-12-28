import { describe, expect, it } from 'vitest';
import type { CheckInRider } from '../../../adminTypes';
import { givenAlready, moreFound, teamsIn } from './checkInWords';

const rider = (id: string, entryId: string, bib: string | null, shirt: string | null, teamName: string | null = 'Falcons') =>
    ({ id, entryId, teamName, firstName: id, lastName: 'X', checkIn: { bibGivenAt: bib, tshirtGivenAt: shirt } }) as unknown as CheckInRider;

describe('teamsIn', () => {
    it('gives one row for riders of one entry, with what is still to give', () => {
        expect(teamsIn([rider('a', 'e1', null, null), rider('b', 'e1', '2027-05-09', null), rider('c', 'e2', null, null)])).toEqual([
            { entryId: 'e1', name: 'Falcons', riders: 2, bib: 1, tshirt: 2 },
        ]);
    });
    it('names a family by a rider', () => {
        expect(teamsIn([rider('jane', 'e1', null, null, null), rider('b', 'e1', null, null, null)])[0].name).toBe('Jane X and family');
    });
});

describe('moreFound', () => {
    it('says how many more there are', () => expect(moreFound(20, 34)).toBe('14 more match. Type more of the name, or the bib.'));
    it('says nothing when all are shown', () => {
        expect(moreFound(5, 5)).toBeNull();
        expect(moreFound(5, undefined)).toBeNull();
    });
});

describe('givenAlready', () => {
    it('reads who gave it, so the desk sees it as given', () => {
        expect(givenAlready('bib', { at: '2027-05-09T04:00:00Z', by: 'desk2@x' })).toEqual({ bibGivenAt: '2027-05-09T04:00:00Z', bibGivenBy: 'desk2@x' });
        expect(givenAlready('bib', undefined)).toBeNull();
    });
});
