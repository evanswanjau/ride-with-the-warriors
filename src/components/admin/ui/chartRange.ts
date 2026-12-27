/** Shared chart settings for the Overview and Analytics pages. */
export type ChartRange = '7d' | '30d' | '6m';

/** Keeps the last 7 or 30 days of a daily series; 6m keeps all of it (the server sends six months). */
export function sliceRange<T>(rows: T[] | undefined, range: ChartRange): T[] {
    return (rows ?? []).slice(range === '7d' ? -7 : range === '30d' ? -30 : undefined);
}

/** X-axis props that keep date labels readable for each range. */
export function rangeAxis(range: ChartRange) {
    return {
        interval: range === '7d' ? 0 : range === '30d' ? 4 : 29,
        tickFormatter: range === '6m' ? (v: string) => v.split(' ')[0] : undefined,
    };
}

const FONT = 'var(--font-sans)';

export const axisTick = { fontSize: 13, fontFamily: FONT, fill: 'var(--ad-t3)' };

/** 12500 -> "12.5k" */
export const thousands = (v: number) => (v >= 1000 ? `${v / 1000}k` : String(v));

export const legendStyle = { fontFamily: FONT, fontSize: 14 };

/** Chart tooltip box; the variables follow the admin theme. */
export const tooltipStyle = {
    backgroundColor: 'var(--ad-surface)', color: 'var(--ad-t1)', border: '1px solid var(--ad-border2)', borderRadius: 8, padding: '8px 12px', fontFamily: FONT, fontSize: 14,
};
