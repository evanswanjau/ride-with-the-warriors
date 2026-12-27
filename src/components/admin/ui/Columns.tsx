export interface ColumnRow {
    label: string;
    count: number;
}

/** Small upright bars in a fixed order (ages, kit sizes), each with its number on top. */
export default function Columns({ rows }: { rows: ColumnRow[] }) {
    const top = Math.max(1, ...rows.map(r => r.count));
    return (
        <dl className="ad-cols">
            {rows.map(r => (
                <div key={r.label}>
                    <dt>{r.label}</dt>
                    <dd><b>{r.count.toLocaleString()}</b><i style={{ height: `${(r.count / top) * 100}%` }} /></dd>
                </div>
            ))}
        </dl>
    );
}
