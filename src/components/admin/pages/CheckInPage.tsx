import { useState, type CSSProperties } from 'react';
import { LuBike, LuCheck, LuSearch, LuX } from 'react-icons/lu';
import { useLocation } from 'react-router-dom';
import type { CheckInItem, CheckInRider } from '../../../adminTypes';
import { can, canChange } from '../access';
import { bibEms } from '../bibFit';
import { adminApi } from '../api/adminApi';
import { AdminApiError, errorMessage } from '../api/http';
import { useLoad } from '../hooks/useLoad';
import { useMayOpen } from '../hooks/useMayOpen';
import { useUrlFilters } from '../hooks/useUrlFilters';
import { inYear, searchLink } from '../links';
import { useAdminShell } from '../useAdminShell';
import BackLink from '../ui/BackLink';
import { Button, ButtonLink } from '../ui/Button';
import ConfirmWindow from '../ui/ConfirmWindow';
import { EmptyState, ErrorBanner } from '../ui/Feedback';
import PageHeader from '../ui/PageHeader';
import SearchBox from '../ui/SearchBox';
import { cap, timeOrDay } from '../ui/format';
import { givenAlready, moreFound, stillToGet, teamsIn, type DeskTeam } from './checkInWords';
import { fullName } from './registrationFields';
import './checkIn.css';
import Link from '../ui/Link';

type Marks = CheckInRider['checkIn'];
interface Item {
    item: CheckInItem;
    label: string;
    at: 'bibGivenAt' | 'tshirtGivenAt' | 'bikeGivenAt';
    by: 'bibGivenBy' | 'tshirtGivenBy' | 'bikeGivenBy';
}
const ITEMS: Item[] = [
    { item: 'bib', label: 'Bib', at: 'bibGivenAt', by: 'bibGivenBy' },
    { item: 'tshirt', label: 'T-shirt', at: 'tshirtGivenAt', by: 'tshirtGivenBy' },
    { item: 'bike', label: 'Hire bike', at: 'bikeGivenAt', by: 'bikeGivenBy' },
];

/** Race-day desk, made for a phone: find a rider by name, phone or bib; tick what they were given. */
export default function CheckInPage() {
    const { admin, year } = useAdminShell();
    const kits = can(admin, 'checkin');
    const bikes = can(admin, 'bikes');
    const canMark = canChange(admin);
    const mayOpen = useMayOpen();
    const url = useUrlFilters();
    const here = useLocation();
    const q = url.get('search').trim();
    // A page opened from here comes back to the same search.
    const state = { back: { to: `/admin/checkin${here.search}`, label: 'check-in', state: here.state } };
    const search = useLoad(() => (q.length >= 2 ? adminApi.checkIn.search(q, year) : Promise.resolve({ riders: [] as CheckInRider[], total: 0 })), `${year}|${q}`, 'Search failed');
    const [overrides, setOverrides] = useState<Record<string, Marks>>({});
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [takingBack, setTakingBack] = useState<{ rider: CheckInRider; item: Item } | null>(null);

    /** A whole team or family about to get theirs. */
    const [team, setTeam] = useState<{ team: DeskTeam; item: 'bib' | 'tshirt'; names: ReturnType<typeof stillToGet> } | null>(null);
    /** "Already given at 7:04 by Jane", on the rider it is about. */
    const [refused, setRefused] = useState<Record<string, string>>({});

    // A new answer from the server knows better than what this desk ticked before.
    const [answer, setAnswer] = useState(search.data);
    if (search.data !== answer) { setAnswer(search.data); setOverrides({}); setRefused({}); }

    const next = () => {
        url.set({ search: '' });
        document.querySelector<HTMLInputElement>('.ci-search input')?.focus();
    };

    const mark = async (rider: CheckInRider, item: CheckInItem, given: boolean) => {
        const { checkIn } = await adminApi.checkIn.mark(rider.id, item, given);
        setOverrides(o => ({ ...o, [rider.id]: checkIn }));
        setRefused({});
    };

    const give = async (rider: CheckInRider, item: CheckInItem) => {
        setBusy(`${rider.id}:${item}`);
        setError(null);
        setRefused({});
        try {
            await mark(rider, item, true);
        } catch (e) {
            // The other desk was first: show it as given, and by whom.
            const theirs = e instanceof AdminApiError && e.code === 'ALREADY_GIVEN' ? givenAlready(item, e.details) : null;
            if (theirs) {
                setOverrides(o => ({ ...o, [rider.id]: { ...(rider.checkIn ?? {}), ...theirs } as Marks }));
                setRefused({ [rider.id]: errorMessage(e, '') });
                return;
            }
            setError(errorMessage(e, 'Could not save. Try again.'));
        } finally {
            setBusy(null);
        }
    };

    /** Asks first, naming the whole team: the search may have found only some of them. */
    const askTeam = async (team: DeskTeam, item: 'bib' | 'tshirt') => {
        setBusy(team.entryId);
        setError(null);
        try {
            const { riders: all } = await adminApi.checkIn.entry(team.entryId);
            setTeam({ team, item, names: stillToGet(all, item) });
        } catch (e) {
            setError(errorMessage(e, 'Could not load the team. Try again.'));
        } finally {
            setBusy(null);
        }
    };

    const giveTeam = async ({ team: { entryId }, item }: NonNullable<typeof team>) => {
        const { checkIns } = await adminApi.checkIn.markEntry(entryId, item);
        setOverrides(o => ({ ...o, ...Object.fromEntries(checkIns.map(c => [c.registrationId, c])) }));
    };

    const riders = (q.length < 2 ? [] : search.data?.riders ?? []).map(r => (r.id in overrides ? { ...r, checkIn: overrides[r.id] } : r));
    const teams = canMark && kits ? teamsIn(riders).filter(t => t.bib + t.tshirt > 0) : [];
    const more = moreFound(riders.length, search.data?.total);
    // A bib number is typed very large; a name or phone needs the smaller size to fit.
    const looksLikeBib = /^\d{1,5}$/.test(q);

    const itemRow = (r: CheckInRider, i: Item, marks: Marks, compact: boolean) => {
        const at = marks?.[i.at];
        const what = i.item === 'tshirt' && r.tshirtSize ? `${i.label} ${r.tshirtSize}` : i.label;
        const className = `ci-item${at ? ' done' : ''}`;
        const words = at
            ? compact ? <><b>{what}</b><small>{timeOrDay(at)}</small></>
                : <><span><b>{i.label} given</b><small>{timeOrDay(at)} by {marks?.[i.by]}</small></span><LuCheck aria-hidden /></>
            : <><b>{canMark ? `Give ${what.charAt(0).toLowerCase()}${what.slice(1)}` : `${what} not given yet`}</b><i className="ci-ring" /></>;
        if (!canMark) return <div key={i.item} className={className}>{words}</div>;
        return (
            <button
                key={i.item}
                type="button"
                className={className}
                disabled={busy === `${r.id}:${i.item}`}
                aria-pressed={!!at}
                aria-label={at ? `${i.label} ✓ given ${timeOrDay(at)}` : undefined}
                onClick={() => (at ? setTakingBack({ rider: r, item: i }) : give(r, i.item))}
            >
                {words}
            </button>
        );
    };

    const card = (r: CheckInRider) => {
        const marks = r.checkIn;
        const hire = r.bikeHire?.status;
        const items = ITEMS.filter(i => (i.item === 'bike' ? hire === 'PAID' || hire === 'COLLECTED' : kits));
        const allGiven = hire !== 'PENDING' && items.length > 0 && items.every(i => marks?.[i.at]);
        const name = fullName(r);
        const rider = <Link to={inYear(`/admin/registrations/${r.id}`, year)} state={state}>{name}</Link>;
        return (
            <li key={r.id} aria-label={name}>
                {refused[r.id] && <p className="cm-warn ci-refused" role="alert">{refused[r.id]}</p>}
                {allGiven ? (
                    <>
                        <div className="ci-all" role="status">
                            <LuCheck aria-hidden />
                            {r.bibNumber && <div className="ci-all-bib" style={{ '--bib-ems': bibEms(r.bibNumber) } as CSSProperties}>{r.bibNumber}</div>}
                            <div className="ci-all-word">All given</div>
                            <div className="ci-all-name">{rider}, {cap(r.circuitId)}</div>
                        </div>
                        <div className="ci-items ci-items--given">
                            {canMark && <p>Tap an item to take it back</p>}
                            {items.map(i => itemRow(r, i, marks, true))}
                        </div>
                    </>
                ) : (
                    <>
                        <div className="ci-head"><span className="ci-name">{rider}</span><span className="ci-bib">{r.bibNumber ?? 'No bib'}</span></div>
                        <div className="ci-meta">{[cap(r.circuitId), r.category ?? 'Rider', r.teamName, kits && `T-shirt ${r.tshirtSize ?? 'not set'}`].filter(Boolean).join(', ')}</div>
                        {kits && <div className="ci-id">ID or passport <b>{r.idNumber || 'not given'}</b></div>}
                        <div className="ci-items">{items.map(i => itemRow(r, i, marks, false))}</div>
                    </>
                )}
                {hire === 'PENDING' && (can(admin, 'money')
                    ? <Link className="ci-unpaid" to={searchLink('bike-hires', r.id, year)} state={state}><LuBike aria-hidden /><span><b>Hire bike not paid</b><small>Open it in Bike hires</small></span></Link>
                    : <div className="ci-unpaid"><LuBike aria-hidden /><span><b>Hire bike not paid</b><small>Send them to someone with Money</small></span></div>)}
                {bikes && !kits && !hire && <p className="ci-meta">No hire bike</p>}
                {hire === 'RETURNED' && <p className="ci-meta">Hire bike returned</p>}
                {allGiven && riders.length === 1 && <button type="button" className="ci-next" onClick={next}>Next rider</button>}
            </li>
        );
    };

    return (
        <div className="ci-page">
            <BackLink />
            <PageHeader title="Check-in" />
            <div className={`ci-search${looksLikeBib ? ' is-bib' : ''}`}>
                <SearchBox label="Search riders" placeholder="Bib, name or phone" value={url.get('search')} onSearch={text => url.set({ search: text })} autoFocus />
                {q && <button type="button" className="ci-clear" aria-label="Clear search" onClick={next}><LuX aria-hidden /></button>}
            </div>
            {(error || search.error) && <ErrorBanner message={error ?? search.error ?? ''} actionLabel={error ? 'Close' : 'Retry'} onAction={() => { if (error) setError(null); else search.reload(); }} />}
            {q.length < 2 ? <EmptyState>Type at least 2 letters or digits.</EmptyState>
                : riders.length > 0 ? <>
                    {teams.map(t => (
                        <div key={t.entryId} className="ci-team">
                            <span><b>{t.name}</b><small>{t.riders} riders found</small></span>
                            {t.bib > 0 && <Button disabled={busy === t.entryId} onClick={() => askTeam(t, 'bib')}>Give all bibs</Button>}
                            {t.tshirt > 0 && <Button disabled={busy === t.entryId} onClick={() => askTeam(t, 'tshirt')}>Give all T-shirts</Button>}
                        </div>
                    ))}
                    <ul className={`ci-list${search.loading ? ' is-loading' : ''}`} aria-busy={search.loading}>{riders.map(card)}</ul>
                    {more && <p className="ci-more">{more}</p>}
                </>
                    : search.loading ? <EmptyState>Searching…</EmptyState>
                        : !search.error && (
                            <div className="ci-none">
                                <p><b>No paid rider matches “{q}”.</b> They may not have paid yet.{!mayOpen('/admin/registrations') && ' Ask someone with Registrations.'}</p>
                                <ButtonLink to={searchLink('registrations', q, year)} state={state}><LuSearch aria-hidden /> Look in Registrations</ButtonLink>
                            </div>
                        )}
            {!canMark && <p className="ci-note">You can search and see what was given, but not tick it.</p>}

            {team && (
                <ConfirmWindow
                    title={`Give ${team.item === 'bib' ? 'bibs' : 'T-shirts'} to all of ${team.team.name}?`}
                    body={`Every paid rider in ${team.team.name} who does not have ${team.item === 'bib' ? 'a bib' : 'a T-shirt'} yet is marked as given.`}
                    names={team.names}
                    confirmLabel={team.item === 'bib' ? 'Give the bibs' : 'Give the T-shirts'}
                    keepLabel="Not yet"
                    onConfirm={() => giveTeam(team)}
                    onDone={() => setTeam(null)}
                    onClose={() => setTeam(null)}
                />
            )}
            {takingBack && (
                <ConfirmWindow
                    title={`Take back the ${takingBack.item.label.toLowerCase()}?`}
                    body={`Use this when it was ticked by mistake or handed back. ${takingBack.item.item === 'bike' ? 'The bike hire goes back to paid, waiting to be handed over.' : 'It can be given again at any time.'}`}
                    names={[{ name: fullName(takingBack.rider), note: takingBack.rider.bibNumber ?? undefined }]}
                    confirmLabel="Take it back"
                    keepLabel="Leave it"
                    onConfirm={() => mark(takingBack.rider, takingBack.item.item, false)}
                    onDone={() => setTakingBack(null)}
                    onClose={() => setTakingBack(null)}
                />
            )}
        </div>
    );
}
