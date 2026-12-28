import { useState } from 'react';
import type { OptionCounts } from '../../../adminTypes';
import type { useUrlFilters } from '../hooks/useUrlFilters';
import DateRange from '../ui/DateRange';
import { kenyaToday, rangeLabel } from '../ui/dates';
import { FilterButton, MoreFilters, TickList } from '../ui/FilterButton';
import SearchBox from '../ui/SearchBox';
import { chosenLabel, CLEARED, EXTRA_FILTERS, MAIN_FILTERS, tickOptions, type FilterDef } from './registrationFilters';

interface Props {
    url: ReturnType<typeof useUrlFilters>;
    /** Riders per option; null while they load. */
    counts: OptionCounts | null;
    placeholder?: string;
}

/** The search box and the filter buttons above the Registrations list and the Bibs. */
export default function RegistrationTools({ url, counts, placeholder = 'Search name, phone, ID number or team' }: Props) {
    /** The open list: a filter's key, 'date' or 'more'. */
    const [open, setOpen] = useState<string | null>(null);
    const opener = (key: string) => (on: boolean) => setOpen(now => (on ? key : now === key ? null : now));

    const range = { from: url.get('from'), to: url.get('to') };
    // An extra filter joins the row while it is on or its list is open.
    const shown = EXTRA_FILTERS.filter(f => url.get(f.key) || open === f.key);
    const anything = Object.keys(CLEARED).some(url.get);

    const tick = (f: FilterDef) => {
        const chosen = url.list(f.key);
        return (
            <FilterButton key={f.key} label={f.label} value={chosenLabel(f, chosen)} onClear={() => url.set({ [f.key]: '' })} open={open === f.key} onOpen={opener(f.key)}>
                <TickList options={tickOptions(f, counts, chosen)} chosen={chosen} onChange={v => url.set({ [f.key]: v })} />
            </FilterButton>
        );
    };

    return (
        <div className="ui-tools rg-tools">
            <SearchBox value={url.get('search')} onSearch={search => url.set({ search })} placeholder={placeholder} />
            {MAIN_FILTERS.map(tick)}
            <FilterButton label="Registered" value={rangeLabel(range, kenyaToday())} onClear={() => url.set({ from: '', to: '' })} open={open === 'date'} onOpen={opener('date')}>
                <DateRange value={range} onChange={r => url.set({ from: r.from, to: r.to })} />
            </FilterButton>
            {shown.map(tick)}
            <MoreFilters items={EXTRA_FILTERS.filter(f => !shown.includes(f))} open={open === 'more'} onOpen={opener('more')} onPick={setOpen} />
            {anything && <button type="button" className="ui-clear" onClick={() => url.set(CLEARED)}>Clear all</button>}
        </div>
    );
}
