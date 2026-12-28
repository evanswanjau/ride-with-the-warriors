/** Shared chart settings for the Overview and Analytics pages. */
import type { DayStats } from '../../../adminTypes';
import { shortDay } from './format';

export type ChartRange = '7d' | '30d' | 'all';

/** The last 7 or 30 days, or every day since the first registration or payment. */
export function sliceRange(rows: DayStats[] | undefined, range: ChartRange): DayStats[] {
    const days = rows ?? [];
    if (range !== 'all') return days.slice(range === '7d' ? -7 : -30);
    const first = days.findIndex(d => d.registrations > 0 || d.revenue > 0);
    return first < 0 ? [] : days.slice(first);
}

/** The days for a money line: today joins once money has come in, so an early morning does not look like a crash. */
export function finishedDays(days: DayStats[], now = new Date()): DayStats[] {
    const last = days.at(-1);
    return last && last.revenue === 0 && last.day === now.toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' }) ? days.slice(0, -1) : days;
}

export const dayLabel = (day: unknown) => shortDay(`${String(day)}T12:00:00Z`);

export const axisTick = { fontSize: 12, fontFamily: 'var(--font-sans)', fill: 'var(--ad-t3)' };

/** 12500 -> "12.5k" */
export const thousands = (v: number) => (v >= 1000 ? `${v / 1000}k` : String(v));

/** Chart tooltip box; the variables follow the admin theme. */
export const tooltipStyle = {
    backgroundColor: 'var(--ad-surface)', color: 'var(--ad-t1)', border: '1px solid var(--ad-border2)', borderRadius: 4, padding: '8px 12px', fontFamily: 'var(--font-sans)', fontSize: 13,
};
