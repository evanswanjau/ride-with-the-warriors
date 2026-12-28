/** Date filters: Kenyan days as YYYY-MM-DD, both ends included; an empty end is open. */
export interface Range { from: string; to: string }

const NAME = (day: string, options: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });
const move = (day: string, days: number) => new Date(Date.parse(`${day}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** The month `back` months before the day's own. */
function month(day: string, back: number): Range {
    const [y, m] = day.split('-').map(Number);
    const iso = (d: number) => new Date(Date.UTC(y, m - 1 - back + (d ? 0 : 1), d, 12)).toISOString().slice(0, 10);
    return { from: iso(1), to: iso(0) };
}

export const kenyaToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' });

/** The usual ranges, seen from `today`. */
export function presets(today: string): { label: string; range: Range }[] {
    return [
        { label: 'Today', range: { from: today, to: today } },
        { label: 'Last 7 days', range: { from: move(today, -6), to: today } },
        ...[0, 1].map(back => { const range = month(today, back); return { label: NAME(range.from, { month: 'long' }), range }; }),
    ];
}

/** "December", "Last 7 days", "3 Dec to 9 Dec", "From 3 Dec", "Until 9 Dec"; empty when no dates are set. */
export function rangeLabel({ from, to }: Range, today: string): string {
    if (!from && !to) return '';
    const preset = presets(today).find(p => p.range.from === from && p.range.to === to);
    if (preset) return preset.label;
    const day = (d: string) => NAME(d, { day: 'numeric', month: 'short', ...(d.slice(0, 4) === today.slice(0, 4) ? {} : { year: 'numeric' }) });
    if (!to) return `From ${day(from)}`;
    if (!from) return `Until ${day(to)}`;
    return from === to ? day(from) : `${day(from)} to ${day(to)}`;
}
