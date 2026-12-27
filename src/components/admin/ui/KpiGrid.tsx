import type { ReactNode } from 'react';

export interface Kpi {
    label: string;
    val: ReactNode;
    /** 'red' for a number that needs someone to act; leave out otherwise. */
    cls?: 'red';
}

export default function KpiGrid({ items }: { items: Kpi[] }) {
    return (
        <div className={`ad-kpi-grid${items.length === 6 ? ' ad-kpi-grid--six' : ''}`}>
            {items.map(k => (
                <div key={k.label} className="ad-kpi">
                    <div className="ad-kpi-label">{k.label}</div>
                    <div className={`ad-kpi-value ${k.cls ?? ''}`}>{k.val}</div>
                </div>
            ))}
        </div>
    );
}
