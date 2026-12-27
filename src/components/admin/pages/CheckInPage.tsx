import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LuX } from 'react-icons/lu';
import type { CheckInItem, CheckInRider } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { errorMessage } from '../api/http';
import { useDebounced } from '../hooks/useDebounced';
import { useLoad } from '../hooks/useLoad';
import { hasRole } from '../roles';
import { useAdminShell } from '../useAdminShell';
import { EmptyState, ErrorBanner } from '../ui/Feedback';
import PageHeader from '../ui/PageHeader';
import { cap } from '../ui/format';
import './checkIn.css';

const ITEMS: { item: CheckInItem; label: string; at: 'bibGivenAt' | 'tshirtGivenAt' | 'bikeGivenAt'; by: 'bibGivenBy' | 'tshirtGivenBy' | 'bikeGivenBy' }[] = [
    { item: 'bib', label: 'Bib', at: 'bibGivenAt', by: 'bibGivenBy' },
    { item: 'tshirt', label: 'T-shirt', at: 'tshirtGivenAt', by: 'tshirtGivenBy' },
    { item: 'bike', label: 'Hire bike', at: 'bikeGivenAt', by: 'bikeGivenBy' },
];

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const Tick = ({ size }: { size: number }) => (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true"><path d="M6 21l10 10L35 8" fill="none" stroke="currentColor" strokeWidth="6" /></svg>
);

/** Race-day desk, made for a phone: find a rider by name, phone or bib; tick what they were given. */
export default function CheckInPage() {
    const { admin, year } = useAdminShell();
    const canMark = hasRole(admin, 'admin');
    const [params] = useSearchParams();
    const [query, setQuery] = useState(params.get('search') ?? '');
    const q = useDebounced(query.trim(), 300);
    const search = useLoad(() => (q.length >= 2 ? adminApi.checkIn.search(q, year) : Promise.resolve({ riders: [] as CheckInRider[] })), `${year}|${q}`, 'Search failed');
    const [overrides, setOverrides] = useState<Record<string, CheckInRider['checkIn']>>({});
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const next = () => {
        setQuery('');
        document.getElementById('ci-search')?.focus();
    };

    const toggle = async (rider: CheckInRider, item: CheckInItem, given: boolean) => {
        setBusy(`${rider.id}:${item}`);
        setError(null);
        try {
            const { checkIn } = await adminApi.checkIn.mark(rider.id, item, given);
            setOverrides(o => ({ ...o, [rider.id]: checkIn }));
        } catch (e) {
            setError(errorMessage(e, 'Could not save. Try again.'));
        } finally {
            setBusy(null);
        }
    };

    const riders = search.data?.riders ?? [];
    // A bib number is typed very large; a name or phone needs the smaller size to fit.
    const looksLikeBib = /^\d{1,5}$/.test(query.trim());

    const itemButton = (r: CheckInRider, i: (typeof ITEMS)[number], marks: CheckInRider['checkIn'], compact: boolean) => {
        const at = marks?.[i.at];
        const what = i.item === 'tshirt' && r.tshirtSize ? `${i.label} ${r.tshirtSize}` : i.label;
        return (
            <button
                key={i.item}
                className={`ci-item${at ? ' done' : ''}`}
                disabled={!canMark || busy === `${r.id}:${i.item}`}
                aria-pressed={!!at}
                aria-label={at ? `${i.label} ✓ given ${time(at)}` : undefined}
                onClick={() => {
                    if (at && !window.confirm(`Take back the ${i.label.toLowerCase()} mark for ${cap(r.firstName)}?`)) return;
                    toggle(r, i.item, !at);
                }}
            >
                {!at ? <><b>Give {what.charAt(0).toLowerCase() + what.slice(1)}</b><i className="ci-ring" /></>
                    : compact ? <><b>{what}</b><small>{time(at)}</small></>
                        : <><span><b>{i.label} given</b><small>{time(at)} by {marks?.[i.by]}</small></span><Tick size={42} /></>}
            </button>
        );
    };

    return (
        <div className="ci-page">
            <PageHeader title="Check-in" />
            <div>
                <label className="ci-search-label" htmlFor="ci-search">Bib, name or phone</label>
                <div className="ci-search-box">
                    <input
                        id="ci-search"
                        className={`ci-search${looksLikeBib ? ' is-bib' : ''}`}
                        type="search"
                        inputMode="search"
                        autoFocus
                        autoComplete="off"
                        aria-label="Search riders"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                    />
                    {query && <button type="button" className="ci-clear" aria-label="Clear search" onClick={next}><LuX /></button>}
                </div>
            </div>
            {(error || search.error) && <ErrorBanner message={error ?? search.error ?? ''} actionLabel="Close" onAction={() => { setError(null); search.clearError(); }} />}
            {q.length < 2 ? <EmptyState>Type at least 2 letters or digits.</EmptyState>
                : !search.loading && riders.length === 0 ? <EmptyState>No paid rider matches “{q}”.</EmptyState>
                    : (
                        <ul className="ci-list">
                            {riders.map(r => {
                                const marks = r.id in overrides ? overrides[r.id] : r.checkIn;
                                const items = ITEMS.filter(i => i.item !== 'bike' || r.bikeHire);
                                const allGiven = items.every(i => marks?.[i.at]);
                                const name = `${cap(r.firstName)} ${cap(r.lastName)}`;
                                return (
                                    <li key={r.id} aria-label={name}>
                                        {allGiven ? (
                                            <>
                                                <div className="ci-all" role="status">
                                                    <Tick size={92} />
                                                    {r.bibNumber && <div className="ci-all-bib">{r.bibNumber}</div>}
                                                    <div className="ci-all-word">All given</div>
                                                    <div className="ci-all-name">{name}, {cap(r.circuitId)}</div>
                                                </div>
                                                <div className="ci-items ci-items--given">
                                                    <p>Tap an item to take it back</p>
                                                    {items.map(i => itemButton(r, i, marks, true))}
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                <div className="ci-head"><span className="ci-name">{name}</span><span className="ci-bib">{r.bibNumber ?? 'No bib'}</span></div>
                                                <div className="ci-meta">{[cap(r.circuitId), r.category ?? 'Rider', r.teamName, `T-shirt ${r.tshirtSize ?? 'not set'}`].filter(Boolean).join(' · ')}</div>
                                                <div className="ci-items">{items.map(i => itemButton(r, i, marks, false))}</div>
                                            </>
                                        )}
                                        {allGiven && riders.length === 1 && <button type="button" className="ci-next" onClick={next}>Next rider</button>}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
            {!canMark && <div className="ad-insight">Viewers can search; ticking items needs the Admin role.</div>}
        </div>
    );
}
