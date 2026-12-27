export interface BarRow {
    label: string;
    count: number;
}

/** Labelled bars with the number at the end. `max` is the full width; the largest row by default. */
export default function Bars({ rows, max, layout }: { rows: BarRow[]; max?: number; layout?: 'short' | 'stacked' }) {
    const full = Math.max(1, max ?? Math.max(...rows.map(r => r.count), 1));
    return (
        <div className={`ad-bars${layout ? ` ad-bars--${layout}` : ''}`}>
            {rows.map(r => (
                <div key={r.label} className="ad-bar">
                    <span>{r.label}</span>
                    <div className="ad-bar-track"><div style={{ width: `${Math.min(100, (r.count / full) * 100)}%` }} /></div>
                    <b>{r.count.toLocaleString()}</b>
                </div>
            ))}
        </div>
    );
}
