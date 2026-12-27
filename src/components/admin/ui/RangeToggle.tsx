import type { ChartRange } from './chartRange';

const LABEL: Record<ChartRange, string> = { '7d': '7D', '30d': '30D', '6m': '6M' };

export default function RangeToggle({ value, onChange }: { value: ChartRange; onChange: (r: ChartRange) => void }) {
    return (
        <div className="ad-range">
            {(['7d', '30d', '6m'] as const).map(r => (
                <button key={r} type="button" aria-pressed={value === r} onClick={() => onChange(r)}>{LABEL[r]}</button>
            ))}
        </div>
    );
}
