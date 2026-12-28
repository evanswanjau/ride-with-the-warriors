import type { ReactNode } from 'react';
import { LuClock } from 'react-icons/lu';
import type { RegistrationList } from '../../../adminTypes';
import type { useUrlFilters } from '../hooks/useUrlFilters';
import { STATUS_TABS } from './registrationFilters';

interface Props {
    url: ReturnType<typeof useUrlFilters>;
    /** Null while it loads. */
    list: RegistrationList | null;
    /** "All" does not count cancelled riders. */
    withoutCancelled?: boolean;
    /** After "Not paid for over 7 days". */
    children?: ReactNode;
}

/** Riders by status, with how many are in each, on Registrations and Communications. */
export default function RiderTabs({ url, list, withoutCancelled, children }: Props) {
    const counts = list?.counts ?? {};
    const late = !!url.get('late');
    const all = Object.keys(counts).filter(s => !withoutCancelled || s !== 'CANCELLED');
    const countOf = (statuses: string[]) => (statuses.length ? statuses : all).reduce((n, s) => n + (counts[s] ?? 0), 0);
    return (
        <div className="rg-tabs" role="group" aria-label="Status">
            {STATUS_TABS.map(t => (
                <button key={t.value} type="button" aria-pressed={!late && url.get('status') === t.value} onClick={() => url.set({ status: t.value, late: '' })}>{t.label} <span>{list ? countOf(t.statuses).toLocaleString() : ''}</span></button>
            ))}
            <button type="button" className="rg-late" aria-pressed={late} onClick={() => url.set({ late: late ? '' : '1', status: '' })}><LuClock aria-hidden />Not paid for over 7 days <span>{list?.lateCount?.toLocaleString() ?? ''}</span></button>
            {url.get('bib') === 'missing' && <button type="button" aria-pressed onClick={() => url.set({ bib: '' })}>No bib yet <span>{list?.totals?.riders.toLocaleString() ?? ''}</span></button>}
            {children}
        </div>
    );
}
