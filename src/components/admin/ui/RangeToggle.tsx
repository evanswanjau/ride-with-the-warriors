import type { ChartRange } from './chartRange';

const LABEL: Record<ChartRange, string> = { '7d': '7 days', '30d': '30 days', all: 'Since opening' };

export default function RangeToggle({ value, onChange }: { value: ChartRange; onChange: (r: ChartRange) => void }) {
    return (
        <div className="ad-range" role="group" aria-label="Days shown">
            {(['7d', '30d', 'all'] as const).map(r => (
                <button key={r} type="button" aria-pressed={value === r} onClick={() => onChange(r)}>{LABEL[r]}</button>
            ))}
        </div>
    );
}
