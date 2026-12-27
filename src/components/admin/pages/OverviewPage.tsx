import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DashboardData, LatestItem, ProblemKind } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useDashboard } from '../hooks/useDashboard';
import { useLoad } from '../hooks/useLoad';
import { useAdminShell } from '../useAdminShell';
import { axisTick, dayLabel, sliceRange, thousands, tooltipStyle } from '../ui/chartRange';
import { ErrorBanner } from '../ui/Feedback';
import { cap, circuitShort, kes as plainKes, rideDay, timeOrDay } from '../ui/format';

/** Kept on one line inside a sentence. */
const kes = (n: number | null | undefined) => plainKes(n).replace(' ', '\u00a0');
const LATEST_ROWS = 5;
const LATEST_MORE = 10;
/** Asked for per row shown: an entry and its payment are two items but one row. */
const ITEMS_PER_ROW = 3;
const HOUR_MS = 3_600_000;
const PROBLEMS: Record<ProblemKind, string> = {
    FLAGGED: 'Money does not match',
    FAILED: 'Did not go through',
    EXPIRED: 'No answer from M-Pesa',
};
const PAID_FOR: Record<string, string> = { RAFFLE: 'raffle tickets', BIKE_HIRE: 'bike hire' };

type LinkTo = (page: string, query?: Record<string, string>) => string;

/** Each count is a link to its riders; the bars are parts of one line, so they add up to the first. */
function RegistrationCounts({ d, to }: { d: DashboardData; to: LinkTo }) {
    const r = d.summary?.registrations ?? {};
    const total = r.total ?? 0;
    const [paid, unpaid, cancelled] = [r.paid ?? 0, r.unpaid ?? 0, r.cancelled ?? 0];
    const rows = [
        { label: 'Paid', count: paid, before: 0, status: 'PAID', note: r.complimentary ? `${r.complimentary} ride free` : '' },
        { label: 'Not paid', count: unpaid, before: paid, status: 'UNPAID', note: '' },
        { label: 'Cancelled', count: cancelled, before: paid + unpaid, status: 'CANCELLED', note: '' },
    ];
    return (
        <div className="ov-counts">
            <Link className="ov-count ov-count--total" to={to('registrations')}><b>{total.toLocaleString()}</b><span>Registered</span><span className="ov-part" aria-hidden><i className="is-all" /></span></Link>
            {rows.map(row => (
                <Link key={row.label} className="ov-count" to={to('registrations', { status: row.status })}>
                    <b>{row.count.toLocaleString()}</b>
                    <span>{row.label}{row.note && <small>{row.note}</small>}</span>
                    <span className="ov-part" aria-hidden>
                        <i className={`is-${row.status.toLowerCase()}`} style={{ left: `${(row.before / Math.max(1, total)) * 100}%`, width: `${(row.count / Math.max(1, total)) * 100}%` }} />
                    </span>
                </Link>
            ))}
        </div>
    );
}

function Money({ d, to }: { d: DashboardData; to: LinkTo }) {
    const days = sliceRange(d.dailyStats, '30d');
    const today = days.at(-1)?.revenue ?? 0;
    return (
        <>
            <p className="ov-money">
                <Link to={to('payments', { status: 'PAID' })}><b>{kes(d.money?.amount)}</b> from <b>{(d.money?.payments ?? 0).toLocaleString()}</b> payments</Link>
                <span>{today > 0 ? `${kes(today)} today` : 'Nothing yet today'}</span>
            </p>
            <ResponsiveContainer width="100%" height={118}>
                <BarChart data={days} margin={{ top: 6, right: 0, left: 14, bottom: 0 }} barCategoryGap={3}>
                    <XAxis dataKey="day" tick={axisTick} tickFormatter={dayLabel} axisLine={{ stroke: 'var(--ad-border2)' }} tickLine={false} interval={6} height={22} />
                    <YAxis orientation="right" width={38} tick={axisTick} axisLine={false} tickLine={false} tickCount={3} tickFormatter={thousands} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--ad-raised)' }} labelFormatter={dayLabel} formatter={v => [kes(Number(v)), 'Received']} />
                    <Bar isAnimationActive={false} dataKey="revenue" fill="var(--ad-mark)" radius={[2, 2, 0, 0]} maxBarSize={20} />
                </BarChart>
            </ResponsiveContainer>
        </>
    );
}

/** How many, and where to fix them: each link opens Payments already filtered. */
function Problems({ d, to }: { d: DashboardData; to: LinkTo }) {
    const groups = (d.paymentProblems ?? []).filter(g => g.count > 0);
    const total = groups.reduce((sum, g) => sum + g.count, 0);
    if (total === 0) return <p className="ov-none">No payment problems.</p>;
    return (
        <section className="ov-problems" aria-labelledby="ov-problems">
            <h2 id="ov-problems"><b>{total}</b> payment {total === 1 ? 'problem' : 'problems'} to sort out</h2>
            <ul>
                {groups.map(g => <li key={g.kind}><Link to={to('payments', { problem: g.kind })}><b>{g.count}</b> {PROBLEMS[g.kind]}</Link></li>)}
            </ul>
            <Link className="ad-page-btn" to={to('payments', { problem: 'ALL' })}>Sort them out</Link>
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
        <section aria-labelledby="ov-latest">
            <div className="ov-head"><h2 id="ov-latest">Latest activity</h2></div>
            {rows.length === 0 && <p className="ov-none">New entries and payments show here.</p>}
            <ol className="ov-latest">
                {rows.slice(0, shown).map(({ item, amount }) => {
                    const name = item.name ? cap(item.name) : 'Someone';
                    return (
                        <li key={`${item.kind}${item.registrationId}${item.at}${item.name}`}>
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
    const places = event?.riderCap;

    return (
        <>
            {error && <ErrorBanner message={error} onAction={reload} />}
            <div className="ad-page-head ad-page-head--base">
                <h1 className="ad-page-title">Overview</h1>
                {event?.date && <p>Ride day is {rideDay(event.date)}</p>}
            </div>
            {!d && !error && <p className="ov-none">Loading…</p>}
            {d && (
                <div className="ov">
                    <section aria-labelledby="ov-reg">
                        <div className="ov-head">
                            <h2 id="ov-reg">Registrations</h2>
                            {places && <span>{Math.max(0, places - (d.summary?.registrations?.paid ?? 0)).toLocaleString()} of {places.toLocaleString()} places left</span>}
                        </div>
                        <RegistrationCounts d={d} to={to} />
                    </section>
                    <section aria-labelledby="ov-money">
                        <div className="ov-head"><h2 id="ov-money">Money received</h2><span>By day, last 30 days</span></div>
                        <Money d={d} to={to} />
                    </section>
                    <Problems d={d} to={to} />
                    <Latest key={year} first={d.latest ?? []} year={year} to={to} />
                </div>
            )}
        </>
    );
}
