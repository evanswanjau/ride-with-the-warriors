import { kenyaToday, presets, type Range } from './dates';
import { TextField } from './Field';

/** The usual ranges and two dates, for a FilterButton. */
export default function DateRange({ value, onChange }: { value: Range; onChange: (range: Range) => void }) {
    return (
        <>
            {presets(kenyaToday()).map(({ label, range }) => {
                const on = value.from === range.from && value.to === range.to;
                return <button key={label} type="button" className="ui-pop-row" aria-pressed={on} onClick={() => onChange(on ? { from: '', to: '' } : range)}>{label}</button>;
            })}
            <div className="ui-pop-dates">
                <TextField label="From" type="date" value={value.from} max={value.to || undefined} onChange={e => onChange({ ...value, from: e.target.value })} />
                <TextField label="To" type="date" value={value.to} min={value.from || undefined} onChange={e => onChange({ ...value, to: e.target.value })} />
            </div>
        </>
    );
}
