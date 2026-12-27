import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { IconType } from 'react-icons';
import { PiScalesFill, PiCaretRight, PiWalletFill, PiHourglassMediumFill, PiHandHeartFill, PiMagnifyingGlass, PiTicketFill, PiXCircleFill } from 'react-icons/pi';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import riders from '../../../assets/admin-riders.webp';
import type { AdminEvent, DashboardData, LatestItem, ProblemKind } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useDashboard } from '../hooks/useDashboard';
import { useLoad } from '../hooks/useLoad';
import { useAdminShell } from '../useAdminShell';
import Avatar from '../ui/Avatar';
import RangeToggle from '../ui/RangeToggle';
import { axisTick, dayLabel, sliceRange, thousands, tooltipStyle, type ChartRange } from '../ui/chartRange';
import { ErrorBanner } from '../ui/Feedback';
import { cap, circuitShort, kes as plainKes, rideDay, timeOrDay } from '../ui/format';

/** Kept on one line inside a sentence. */
const kes = (n: number | null | undefined) => plainKes(n).replace(' ', '\u00a0');
const LATEST_ROWS = 5;
const LATEST_MORE = 10;
/** Asked for per row shown: an entry and its payment are two items but one row. */
const ITEMS_PER_ROW = 3;
const HOUR_MS = 3_600_000;
const PROBLEMS: Record<ProblemKind, { title: string; what: string; Icon: IconType }> = {
    FLAGGED: { title: 'Money does not match', what: 'Wrong amount, or a different phone', Icon: PiScalesFill },
    FAILED: { title: 'Did not go through', what: 'They tried to pay and no money came in', Icon: PiXCircleFill },
    EXPIRED: { title: 'No answer from M-Pesa', what: 'The prompt was sent and nothing came back', Icon: PiHourglassMediumFill },
};
const PAID_FOR: Record<string, string> = { RAFFLE: 'raffle tickets', BIKE_HIRE: 'bike hire' };

type LinkTo = (page: string, query?: Record<string, string>) => string;

/** Finds a rider from anywhere on the page: opens Registrations with the search filled in. */
function FindRider({ to }: { to: LinkTo }) {
    const navigate = useNavigate();
    const [search, setSearch] = useState('');
    const submit = (e: FormEvent) => { e.preventDefault(); navigate(to('registrations', search.trim() ? { search: search.trim() } : {})); };
    return (
        <form className="ov-find" role="search" onSubmit={submit}>
            <PiMagnifyingGlass aria-hidden />
            <input className="ad-input" type="search" aria-label="Find a rider" placeholder="Find a rider by name or phone" value={search} onChange={e => setSearch(e.target.value)} />
        </form>
    );
}

/** Four counts, each a link to its riders, over one bar that shows how they split. */
function Registrations({ d, to }: { d: DashboardData; to: LinkTo }) {
    const r = d.summary?.registrations ?? {};
    const total = r.total ?? 0;
    const today = d.dailyStats?.at(-1)?.registrations ?? 0;
    const share = (n: number) => `${Math.round((n / Math.max(1, total)) * 100)}%`;
    const parts = [
        { label: 'Paid', count: r.paid ?? 0, status: 'PAID', note: `${share(r.paid ?? 0)}, ${r.complimentary ?? 0} ride free` },
        { label: 'Not paid', count: r.unpaid ?? 0, status: 'UNPAID', note: share(r.unpaid ?? 0) },
        { label: 'Cancelled', count: r.cancelled ?? 0, status: 'CANCELLED', note: share(r.cancelled ?? 0) },
    ];
    return (
        <section className="ov-panel" aria-labelledby="ov-reg">
            <div className="ov-head"><h2 id="ov-reg">Registrations</h2><Link className="ad-link" to={to('registrations')}>See all</Link></div>
            <div className="ov-counts">
                <Link className="ov-count" to={to('registrations')}><span>Registered</span><b>{total.toLocaleString()}</b><small>{today > 0 ? `${today} today` : 'None yet today'}</small></Link>
                {parts.map(p => (
                    <Link key={p.status} className="ov-count" to={to('registrations', { status: p.status })}>
                        <span><i className={`is-${p.status.toLowerCase()}`} aria-hidden />{p.label}</span><b>{p.count.toLocaleString()}</b><small>{p.note}</small>
                    </Link>
                ))}
            </div>
            <div className="ov-split" aria-hidden>{parts.filter(p => p.count > 0).map(p => <i key={p.status} className={`is-${p.status.toLowerCase()}`} style={{ flexGrow: p.count }} />)}</div>
        </section>
    );
}

function Money({ d, to }: { d: DashboardData; to: LinkTo }) {
    const [range, setRange] = useState<ChartRange>('30d');
    const days = sliceRange(d.dailyStats, range);
    const today = d.dailyStats?.at(-1)?.revenue ?? 0;
    return (
        <section className="ov-panel ov-moneybox" aria-labelledby="ov-money">
            <div className="ov-head"><h2 id="ov-money">Money received</h2><RangeToggle value={range} onChange={setRange} /></div>
            <p className="ov-money">
                <Link to={to('payments', { status: 'PAID' })}><b>{kes(d.money?.amount)}</b> in total, from {(d.money?.payments ?? 0).toLocaleString()} payments</Link>
                <span>{today > 0 ? `${kes(today)} today` : 'Nothing yet today'}</span>
            </p>
            <div className="ov-chart">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={days} margin={{ top: 6, right: 0, left: 0, bottom: 0 }} barCategoryGap="22%">
                        <CartesianGrid vertical={false} stroke="var(--ad-border)" />
                        <XAxis dataKey="day" tick={axisTick} tickFormatter={dayLabel} axisLine={{ stroke: 'var(--ad-border2)' }} tickLine={false} interval="preserveStartEnd" minTickGap={40} height={24} />
                        <YAxis width={38} tick={axisTick} axisLine={false} tickLine={false} tickCount={4} tickFormatter={thousands} />
                        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--ad-raised)' }} labelFormatter={dayLabel} formatter={v => [kes(Number(v)), 'Received']} />
                        <Bar isAnimationActive={false} dataKey="revenue" fill="var(--ad-mark)" radius={[4, 4, 0, 0]} maxBarSize={34} />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </section>
    );
}

/** The ride itself: when it is and how full. */
function RideDay({ date: day, places, paid }: { date: string; places: AdminEvent['riderCap']; paid: number }) {
    const [date, left] = rideDay(day).split(', ');
    return (
        <section className="ov-panel ov-ride" aria-labelledby="ov-ride">
            <img src={riders} alt="Riders on the road at an earlier ride" />
            <div className="ov-ride-day">
                <div><h2 id="ov-ride">Ride day</h2><p>{date}</p></div>
                {left && <strong>{left}</strong>}
            </div>
            {places ? (
                <div className="ov-places">
                    <div className="ov-meter" aria-hidden><i style={{ width: `${Math.min(100, (paid / places) * 100)}%` }} /></div>
                    <p><span>{paid.toLocaleString()} of {places.toLocaleString()} places taken</span><span>{Math.max(0, places - paid).toLocaleString()} left</span></p>
                </div>
            ) : null}
        </section>
    );
}

/** How many, and where to fix them: each row opens Payments already filtered. */
function Problems({ d, to }: { d: DashboardData; to: LinkTo }) {
    const groups = (d.paymentProblems ?? []).filter(g => g.count > 0);
    const total = groups.reduce((sum, g) => sum + g.count, 0);
    return (
        <section className="ov-panel ov-problems" aria-labelledby="ov-problems">
            <div className="ov-head"><h2 id="ov-problems">Payment problems{total > 0 && <span className="ov-badge">{total}</span>}</h2>{total > 0 && <Link className="ad-link" to={to('payments', { problem: 'ALL' })}>See all</Link>}</div>
            {total === 0 && <p className="ov-none">None. Every payment went through.</p>}
            <ul>
                {groups.map(g => {
                    const { title, what, Icon } = PROBLEMS[g.kind];
                    return <li key={g.kind}><Link to={to('payments', { problem: g.kind })}><span className="ov-tile" aria-hidden><Icon /></span><span><b>{title}</b><small>{what}</small></span><strong>{g.count}</strong><PiCaretRight aria-hidden /></Link></li>;
                })}
            </ul>
        </section>
    );
}

/** What happened, after the name. The amount has its own column. */
function happened(item: LatestItem): string {
    if (item.kind === 'PAYMENT') {
        if (item.purpose === 'DONATION') return 'Gave a donation';
        const forWhat = item.purpose === 'REGISTRATION' ? 'an entry' : item.purpose && PAID_FOR[item.purpose];
        return forWhat ? `Paid for ${forWhat}` : 'Paid';
    }
    const who = (item.riders ?? 1) > 1 ? ` with ${item.riders} riders` : '';
    return `Registered for ${circuitShort(item.circuit)}${who}`;
}

/** An entry paid within the hour arrives as two items and reads as one row; a later payment is news of its own. */
function joined(items: LatestItem[]) {
    const entries = new Map(items.filter(i => i.kind === 'ENTRY').map(i => [i.registrationId, i]));
    const paid = new Map<LatestItem, number>();
    const rest = items.filter(i => {
        const entry = i.kind === 'PAYMENT' && i.purpose === 'REGISTRATION' ? entries.get(i.registrationId) : undefined;
        if (!entry || Date.parse(i.at) - Date.parse(entry.at) > HOUR_MS) return true;
        paid.set(entry, (paid.get(entry) ?? 0) + (i.amount ?? 0));
        return false;
    });
    return rest.map(item => ({ item, amount: item.kind === 'PAYMENT' ? item.amount : paid.get(item) }));
}

function Latest({ first, year, to }: { first: LatestItem[]; year: number | undefined; to: LinkTo }) {
    const [shown, setShown] = useState(LATEST_ROWS);
    const take = shown * ITEMS_PER_ROW;
    const more = useLoad(async () => (shown > LATEST_ROWS ? { take, items: (await adminApi.latest(year, take)).latest } : null), `latest|${year ?? ''}|${take}`, 'Could not load more activity');
    const rows = joined(more.data?.items ?? first);
    const busy = more.loading && shown > LATEST_ROWS;
    const hasMore = busy || rows.length > shown || (more.data !== null && more.data.items.length >= more.data.take);
    return (
        <section className="ov-panel" aria-labelledby="ov-latest">
            <div className="ov-head"><h2 id="ov-latest">Latest activity</h2></div>
            {rows.length === 0 && <p className="ov-none">New entries and payments show here.</p>}
            <ol className="ov-latest">
                {rows.slice(0, shown).map(({ item, amount }) => {
                    const name = item.name ? cap(item.name) : 'Someone';
                    return (
                        <li key={`${item.kind}${item.registrationId}${item.at}${item.name}`}>
                            {item.kind === 'ENTRY' ? <Avatar name={item.name} /> : <span className="ad-avatar" aria-hidden>{item.purpose === 'RAFFLE' ? <PiTicketFill /> : item.purpose === 'DONATION' ? <PiHandHeartFill /> : <PiWalletFill />}</span>}
                            <time dateTime={item.at}>{timeOrDay(item.at)}</time>
                            {item.registrationId ? <Link to={to(`registrations/${item.registrationId}`)}>{name}</Link> : <b>{name}</b>}
                            <span>{happened(item)}</span>
                            <span className="ov-amount">{amount ? kes(amount) : ''}</span>
                        </li>
                    );
                })}
            </ol>
            {more.error && <ErrorBanner message={more.error} onAction={more.reload} />}
            {hasMore && <button className="ad-page-btn" disabled={busy} onClick={() => setShown(n => n + LATEST_MORE)}>{busy ? 'Loading…' : 'Load more'}</button>}
        </section>
    );
}

export default function OverviewPage() {
    const { year, event } = useAdminShell();
    const { data: d, error, reload } = useDashboard(year);
    const to: LinkTo = (page, query = {}) => `/admin/${page}?${new URLSearchParams({ ...query, ...(year ? { year: String(year) } : {}) })}`;

    return (
        <>
            {error && <ErrorBanner message={error} onAction={reload} />}
            <div className="ad-page-head">
                <h1 className="ad-page-title">Overview</h1>
                <FindRider to={to} />
            </div>
            {!d && !error && <p className="ov-none">Loading…</p>}
            {d && (
                <div className="ov">
                    <div className="ov-col"><Registrations d={d} to={to} /><Money d={d} to={to} /></div>
                    <div className="ov-col">{event?.date && <RideDay date={event.date} places={event.riderCap} paid={d.summary?.registrations?.paid ?? 0} />}<Problems d={d} to={to} /></div>
                    <Latest key={year} first={d.latest ?? []} year={year} to={to} />
                </div>
            )}
        </>
    );
}
