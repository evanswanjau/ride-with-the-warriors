import { describe, expect, it } from 'vitest';
import type { DayStats } from '../../../adminTypes';
import { finishedDays } from './chartRange';

const day = (d: string, revenue: number): DayStats => ({ day: d, revenue, registrations: 0, paid: 0, unpaid: 0, cancelled: 0 });
// 27 December, 11 PM in London is already the 28th in Kenya.
const now = new Date('2026-12-27T23:00:00Z');

describe('finishedDays', () => {
    it('leaves out today while no money has come in, so the line does not fall to zero', () => {
        expect(finishedDays([day('2026-12-27', 500), day('2026-12-28', 0)], now).map(d => d.day)).toEqual(['2026-12-27']);
    });
    it('keeps today once money has come in', () => {
        expect(finishedDays([day('2026-12-27', 500), day('2026-12-28', 200)], now)).toHaveLength(2);
    });
    it('keeps a past day with no money', () => {
        expect(finishedDays([day('2026-12-26', 500), day('2026-12-27', 0)], now)).toHaveLength(2);
    });
    it('copes with no days', () => {
        expect(finishedDays([], now)).toEqual([]);
    });
});
