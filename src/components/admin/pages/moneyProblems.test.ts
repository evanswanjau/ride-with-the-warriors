import { describe, expect, it } from 'vitest';
import type { EntryDetail } from '../../../adminTypes';
import { amountWords, paysFor, problemChoices, savedWords, sameOrder } from './moneyProblems';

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

describe('paysFor', () => {
    const entry = (type: string, n: number, due: { amountKes: number; share: boolean } | null) =>
        ({ type, due, riders: Array.from({ length: n }, () => ({ status: 'UNPAID' })) }) as unknown as EntryDetail;
    it('says if it is the whole team or one rider\'s share', () => {
        expect(paysFor(entry('team', 5, { amountKes: 9000, share: false }))).toBe('the whole team, 5 riders');
        expect(paysFor(entry('team', 5, { amountKes: 1800, share: true }))).toBe('their own share of the team');
    });
    it('says nothing about riders when there is one, and leaves out cancelled ones', () => {
        expect(paysFor(entry('individual', 1, null))).toBe('ride entry');
        const family = entry('family', 3, null);
        family.riders[2].status = 'CANCELLED';
        expect(paysFor(family)).toBe('the whole family, 2 riders');
    });
});

describe('amountWords', () => {
    it('says that a wrong amount for an entry or a bike waits for a decision', () => {
        expect(amountWords(1500, 2000, false)).toBe('KES 500 less than the KES 2,000 to be paid. It is saved and waits for a decision in Payments, under To sort out.');
        expect(amountWords(2500, 2000, false)).toMatch(/^KES 500 more .*To sort out/);
    });
    it('says that raffle tickets and donations become paid whatever the amount', () => {
        expect(amountWords(1500, 2000, true)).toBe('KES 500 less than the KES 2,000 to be paid. It still becomes paid in full.');
    });
    it('says nothing when the amount fits or what is due is not known', () => {
        expect(amountWords(2000, 2000, false)).toBeNull();
        expect(amountWords(2000, undefined, false)).toBeNull();
        expect(amountWords(null, 2000, false)).toBeNull();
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
