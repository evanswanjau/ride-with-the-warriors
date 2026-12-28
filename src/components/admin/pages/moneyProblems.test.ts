import { describe, expect, it } from 'vitest';
import { entryDue, problemChoices, savedWords, sameOrder } from './moneyProblems';

describe('problemChoices', () => {
    it('asks how much went back only when part of the money was right', () => {
        expect(problemChoices('EXTRA', 'entry').asksAmount).toBe(true);
        for (const kind of ['SHORT', 'DUPLICATE', 'CANCELLED', 'NO_ITEM'] as const) expect(problemChoices(kind, 'entry').asksAmount, kind).toBe(false);
    });
    it('says that accepting too little pays the item', () => {
        expect(problemChoices('SHORT', 'raffle order').okBody).toBe('The raffle order becomes paid in full and the usual confirmation is sent.');
    });
    it('says that the money is kept for the others, a kind it does not know too', () => {
        for (const kind of ['DUPLICATE', 'CANCELLED', 'NO_ITEM', 'NEW_KIND']) expect(problemChoices(kind, 'entry').okBody, kind).toMatch(/money is kept/);
    });
});

describe('entryDue', () => {
    const captain = { id: 'c', status: 'UNPAID', isCaptain: true, amount: 10000 };
    const member = { id: 'm', status: 'UNPAID', isCaptain: false, amount: 0 };
    it('is the captain\'s amount for anyone in a team paid as a whole', () => {
        expect(entryDue('team', 'c', [captain, member])).toBe(10000);
        expect(entryDue('team', 'm', [captain, member])).toBe(10000);
    });
    it('is the rider\'s own share when each has one', () => {
        expect(entryDue('team', 'm', [{ ...captain, amount: 2500 }, { ...member, amount: 2500 }])).toBe(2500);
    });
    it('adds up a family, without riders who were cancelled', () => {
        const family = [{ ...captain, amount: 2000 }, { ...member, amount: 1000 }, { ...member, id: 'x', amount: 1000, status: 'CANCELLED' }];
        expect(entryDue('family', 'm', family)).toBe(3000);
    });
});

describe('sameOrder', () => {
    const t = (id: string, createdAt: string) => ({ id, createdAt });
    it('takes the tickets bought in the same minute', () => {
        const mine = t('1', '2026-12-20T10:00:00.000Z');
        const all = [mine, t('2', '2026-12-20T10:00:01.000Z'), t('3', '2026-12-21T10:00:00.000Z')];
        expect(sameOrder(mine, all)).toEqual(['1', '2']);
    });
});

describe('savedWords', () => {
    it('sends the admin to "To sort out" when the amount did not fit', () => {
        expect(savedWords(1500, 'SHORT')).toMatch(/To sort out/);
        expect(savedWords(1500, null)).toBe('Payment of KES 1,500 recorded.');
    });
});
