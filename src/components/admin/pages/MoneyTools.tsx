import { useState } from 'react';
import type { useUrlFilters } from '../hooks/useUrlFilters';
import DateRange from '../ui/DateRange';
import { kenyaToday, rangeLabel } from '../ui/dates';
import { FilterButton, TickList } from '../ui/FilterButton';
import SearchBox from '../ui/SearchBox';
import { chosenWords, tickOptions, type Tick } from './moneyFilters';

interface Props {
    url: ReturnType<typeof useUrlFilters>;
    placeholder: string;
    ticks?: Tick[];
}

/** The search box and the filter buttons above Payments, Raffle and Donations. */
export default function MoneyTools({ url, placeholder, ticks = [] }: Props) {
    /** The open list: a filter's key or 'date'. */
    const [open, setOpen] = useState<string | null>(null);
    const opener = (key: string) => (on: boolean) => setOpen(now => (on ? key : now === key ? null : now));
    const range = { from: url.get('from'), to: url.get('to') };
    const keys = ['search', 'from', 'to', ...ticks.map(t => t.key)];

    return (
        <div className="ui-tools rg-tools">
            <SearchBox value={url.get('search')} onSearch={search => url.set({ search })} placeholder={placeholder} />
            {ticks.map(t => {
                const chosen = url.list(t.key);
                return (
                    <FilterButton key={t.key} label={t.label} value={chosenWords(t, chosen)} onClear={() => url.set({ [t.key]: '' })} open={open === t.key} onOpen={opener(t.key)}>
                        <TickList options={tickOptions(t, chosen)} chosen={chosen} onChange={v => url.set({ [t.key]: v })} />
                    </FilterButton>
                );
            })}
            <FilterButton label="Date" value={rangeLabel(range, kenyaToday())} onClear={() => url.set({ from: '', to: '' })} open={open === 'date'} onOpen={opener('date')}>
                <DateRange value={range} onChange={r => url.set({ from: r.from, to: r.to })} />
            </FilterButton>
            {keys.some(url.get) && <button type="button" className="ui-clear" onClick={() => url.set(Object.fromEntries(keys.map(k => [k, ''])))}>Clear all</button>}
        </div>
    );
}
