import { statusLabel, statusWord } from './format';

/** A status in words. Settled ones stay quiet; the ones someone still has to act on are marked. */
export function StatusPill({ status }: { status: string }) {
    return <span className={`ad-badge ad-badge-${status.toLowerCase()}`}>{statusWord(status)}</span>;
}

interface StatusSelectProps {
    value: string;
    options: readonly string[];
    onChange: (value: string) => void;
    color: string;
}

export function StatusSelect({ value, options, onChange, color }: StatusSelectProps) {
    return (
        <select className="ad-status-select" value={value} onChange={e => onChange(e.target.value)} style={{ color }}>
            {options.map(o => <option key={o} value={o}>{statusLabel(o)}</option>)}
        </select>
    );
}
