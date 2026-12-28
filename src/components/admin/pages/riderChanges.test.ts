import { describe, expect, it } from 'vitest';
import { changeLines, cancelRiderWords } from './riderChanges';

const line = (action: string, details: Record<string, unknown>) =>
    changeLines([{ id: '1', action, details, adminEmail: 'a@b.c', createdAt: '2026-12-28T08:00:00Z', entityId: 'r1' }])[0];

describe('changeLines', () => {
    it('says a rider was cancelled, or taken off an entry still being made', () => {
        expect(line('registration:cancel-rider', { removed: false, reason: 'Injured' })).toMatchObject({ what: ['Rider cancelled'], reason: 'Injured' });
        expect(line('registration:cancel-rider', { removed: true }).what).toEqual(['Rider taken off the entry']);
    });
    it('says what share was paid in cash', () => {
        expect(line('registration:pay-share', { amountKes: 1500 }).what).toEqual(['Share of KES 1,500 paid in cash']);
    });
    it('names a new category and bib', () => {
        expect(line('registration:edit-details', { changes: { category: { from: 'Cubs', to: 'Champs' }, bibNumber: { from: '1', to: '2' } } }).what)
            .toEqual(['Category changed from Cubs to Champs', 'Bib changed from 1 to 2']);
    });
});

describe('cancelRiderWords', () => {
    it('promises a message only to a rider with a place', () => {
        expect(cancelRiderWords('Ann X', 'PAID', 2)).toMatch(/We tell Ann X by SMS and email/);
        expect(cancelRiderWords('Ann X', 'UNPAID', 1)).toBe('The other rider keeps their place. If this entry is still being filled in, Ann X is only taken off it and gets no message. If not, we tell Ann X by SMS and email.');
    });
});
