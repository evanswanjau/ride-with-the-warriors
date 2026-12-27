import { Link } from 'react-router-dom';

export interface ColumnRow {
    label: string;
    count: number;
    /** The list with exactly these riders. */
    to: string;
}

/** Small upright bars in a fixed order (ages, kit sizes), each with its number on top. A bar opens its riders. */
export default function Columns({ rows, state }: { rows: ColumnRow[]; state: unknown }) {
    const top = Math.max(1, ...rows.map(r => r.count));
    return (
        <dl className="ad-cols">
            {rows.map(r => (
                <div key={r.label}>
                    <dt>{r.count > 0 ? <Link className="an-go" to={r.to} state={state} aria-label={`${r.label}, see the riders`}>{r.label}</Link> : r.label}</dt>
                    <dd><b>{r.count.toLocaleString()}</b><i style={{ height: `${(r.count / top) * 100}%` }} /></dd>
                </div>
            ))}
        </dl>
    );
}
