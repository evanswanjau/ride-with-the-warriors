import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { IconType } from 'react-icons';
import { LuScale, LuChevronRight, LuWallet, LuHourglass, LuMessageCircleQuestion, LuHeartHandshake, LuSearch, LuTicket, LuCircleX, LuInbox, LuMailX, LuCircleHelp } from 'react-icons/lu';
import riders from '../../../assets/admin-riders.webp';
import type { AdminEvent, DashboardData, LatestItem, ProblemKind } from '../../../adminTypes';
import { can } from '../access';
import { adminApi } from '../api/adminApi';
import { useDashboard } from '../hooks/useDashboard';
import { useLoad } from '../hooks/useLoad';
import { linksIn, type LinkTo } from '../links';
import { useAdminShell } from '../useAdminShell';
import Avatar from '../ui/Avatar';
import type { Back } from '../ui/BackLink';
import CircuitName from '../ui/CircuitName';
import CircuitRing from '../ui/CircuitRing';
import MoneyChart from '../ui/MoneyChart';
import RangeToggle from '../ui/RangeToggle';
import { sliceRange, type ChartRange } from '../ui/chartRange';
import { ErrorBanner } from '../ui/Feedback';
import { recentFailures } from './sentWords';
import { cap, kes as plainKes, rideDay, timeOrDay } from '../ui/format';
import Link from '../ui/Link';

/** Kept on one line inside a sentence. */
const kes = (n: number | null | undefined) => plainKes(n).replace(' ', '\u00a0');
const LATEST_ROWS = 5;
const LATEST_MORE = 10;
/** Asked for per row shown: an entry and its payment are two items but one row. */
const ITEMS_PER_ROW = 3;
const HOUR_MS = 3_600_000;
const PROBLEMS: Record<ProblemKind, { title: string; what: string; Icon: IconType }> = {
    FLAGGED: { title: 'Money to decide on', what: 'Paid twice, wrong amount, or cancelled', Icon: LuScale },
    FAILED: { title: 'Did not go through', what: 'They tried to pay and no money came in', Icon: LuCircleX },
    EXPIRED: { title: 'No answer from M-Pesa', what: 'The prompt was sent and nothing came back', Icon: LuHourglass },
};
const PAID_FOR: Record<string, string> = { RAFFLE: 'raffle tickets', BIKE_HIRE: 'bike hire' };

/** Links to the other pages; each takes `state` along, so that page can come back here. */
interface Links {
    to: LinkTo;
    state: { back: Back };
}

/** Finds a rider from anywhere on the page: opens Registrations with the search filled in. */
function FindRider({ to, state }: Links) {
    const navigate = useNavigate();
    const [search, setSearch] = useState('');
    const submit = (e: FormEvent) => { e.preventDefault(); navigate(to('registrations', search.trim() ? { search: search.trim() } : {}), { state }); };
    return (
        <form className="ov-find" role="search" onSubmit={submit}>
            <LuSearch aria-hidden />
            <input className="ad-input" type="search" aria-label="Find a rider" placeholder="Find a rider by name or phone" value={search} onChange={e => setSearch(e.target.value)} />
        </form>
    );
}

/** Four counts, each a link to its riders and with a smaller number under it, over one bar that shows how they split. */
function Registrations({ d, to, state }: { d: DashboardData } & Links) {
    const r = d.summary?.registrations ?? {};
    const total = r.total ?? 0;
    const today = d.dailyStats?.at(-1);
    const list = (filters?: Record<string, string>) => to('registrations', filters);
    const share = (n: number) => `${Math.round((n / Math.max(1, total)) * 100)}%`;
    const parts = [
        { label: 'Paid', count: r.paid ?? 0, status: 'PAID', note: `${share(r.paid ?? 0)}, `, more: { text: `${(r.complimentary ?? 0).toLocaleString()} ride free`, link: r.complimentary ? list({ status: 'PAID', place: 'COMPLEMENTARY' }) : null } },
        { label: 'Not paid', count: r.unpaid ?? 0, status: 'UNPAID', note: r.late ? `${share(r.unpaid ?? 0)}, ` : share(r.unpaid ?? 0), more: r.late ? { text: `${r.late.toLocaleString()} for over 7 days`, link: list({ late: '1' }) } : null },
        { label: 'Cancelled', count: r.cancelled ?? 0, status: 'CANCELLED', note: share(r.cancelled ?? 0), more: null },
    ];
    return (
        <section className="ov-panel" aria-labelledby="ov-reg">
            <div className="ov-head"><h2 id="ov-reg">Registrations</h2><Link action className="ad-link" to={list()} state={state}>See all</Link></div>
            <div className="ov-counts">
                <div className="ov-count">
                    <Link className="ov-go" to={list()} state={state}><span>Registered</span><b>{total.toLocaleString()}</b></Link>
                    <small>{today?.registrations ? <Link to={list({ from: today.day, to: today.day })} state={state}>{today.registrations.toLocaleString()} today</Link> : 'None yet today'}</small>
                </div>
                {parts.map(p => (
                    <div key={p.status} className="ov-count">
                        <Link className="ov-go" to={list({ status: p.status })} state={state}><span><i className={`is-${p.status.toLowerCase()}`} aria-hidden />{p.label}</span><b>{p.count.toLocaleString()}</b></Link>
                        <small>{p.note}{p.more && (p.more.link ? <Link to={p.more.link} state={state}>{p.more.text}</Link> : p.more.text)}</small>
                    </div>
                ))}
            </div>
            <div className="ov-split" aria-hidden>{parts.filter(p => p.count > 0).map(p => <i key={p.status} className={`is-${p.status.toLowerCase()}`} style={{ flexGrow: p.count }} />)}</div>
        </section>
    );
}

function Money({ d, to, state }: { d: DashboardData } & Links) {
    const [range, setRange] = useState<ChartRange>('30d');
    const days = sliceRange(d.dailyStats, range);
    const today = d.dailyStats?.at(-1);
    return (
        <section className="ov-panel ov-moneybox" aria-labelledby="ov-money">
            <div className="ov-head"><h2 id="ov-money">Money received</h2><RangeToggle value={range} onChange={setRange} /></div>
            <p className="ov-money">
                <Link to={to('payments', { status: 'PAID' })} state={state}><b>{kes(d.money?.amount)}</b> in total, from {(d.money?.payments ?? 0).toLocaleString()} payments</Link>
                <span>{today?.revenue ? <Link to={to('payments', { status: 'PAID', from: today.day, to: today.day })} state={state}>{kes(today.revenue)} today</Link> : 'Nothing yet today'}</span>
            </p>
            <div className="ov-chart">
                <MoneyChart days={days} height="100%" />
            </div>
        </section>
    );
}

/** The ride itself: when it is and how full. The day and the limit are set on Events. */
function RideDay({ date: day, places, paid, to, state }: { date: string; places: AdminEvent['riderCap']; /** Not known without Registrations. */ paid?: number } & Links) {
    const [date, left] = rideDay(day).split(', ');
    return (
        <section className="ov-panel ov-ride" aria-labelledby="ov-ride">
            <img src={riders} alt="Riders on the road at an earlier ride" />
            <div className="ov-ride-day">
                <div><h2 id="ov-ride">Ride day</h2><p><Link to={to('events')} state={state}>{date}</Link></p></div>
                {left && <strong>{left}</strong>}
            </div>
            {places && paid !== undefined ? (
                <div className="ov-places">
                    <div className="ov-meter" aria-hidden><i style={{ width: `${Math.min(100, (paid / places) * 100)}%` }} /></div>
                    <p><Link to={to('registrations', { status: 'PAID' })} state={state}>{paid.toLocaleString()} of {places.toLocaleString()} places taken</Link><Link to={to('events')} state={state}>{Math.max(0, places - paid).toLocaleString()} left</Link></p>
                </div>
            ) : null}
        </section>
    );
}

/** Where the riders with a place are, in the circuits' own colours. */
function Circuits({ d, to, state }: { d: DashboardData } & Links) {
    return (
        <section className="ov-panel ov-circuits" aria-labelledby="ov-circuits">
            <div className="ov-head"><h2 id="ov-circuits">Circuits</h2><Link className="ad-link" to={to('analytics')} state={state}>Analytics</Link></div>
            <CircuitRing circuits={d.circuits} to={to} state={state} />
        </section>
    );
}

/** How many, and where to fix them: each row opens Payments already filtered. */
function Problems({ d, money: seesMoney, messages, to, state }: { d: DashboardData; money: boolean; messages: boolean } & Links) {
    const groups = (d.paymentProblems ?? []).filter(g => g.count > 0);
    // Other things that wait for someone. When one cannot be read, its row is left out; its own page says why.
    const extra = useLoad(async () => {
        const [said, money, asked, failed] = await Promise.all([
            !seesMoney ? 0 : adminApi.payments.reports().then(r => r.reports.length, () => 0),
            !seesMoney ? 0 : adminApi.payments.unmatched().then(r => r.unmatched.length, () => 0),
            !messages ? 0 : adminApi.enquiries.list({ state: 'waiting', limit: 1 }).then(r => r.waiting, () => 0),
            !messages ? 0 : adminApi.sent.list({ status: 'FAILED', limit: 200 }).then(r => recentFailures(r.notifications), () => 0),
        ]);
        return [
            { key: 'said', count: said, title: 'Riders who say they paid', what: 'They got no confirmation', Icon: LuMessageCircleQuestion, link: to('payments', { problem: 'ALL' }) },
            { key: 'money', count: money, title: 'Money we cannot place', what: 'It came in for nothing on this site', Icon: LuCircleHelp, link: to('payments', { problem: 'ALL' }) },
            { key: 'asked', count: asked, title: 'Contact messages', what: 'They wait for an answer', Icon: LuInbox, link: to('enquiries') },
            { key: 'failed', count: failed, title: 'Messages did not arrive', what: 'SMS and emails of the last week', Icon: LuMailX, link: to('sent', { status: 'FAILED' }) },
        ].filter(x => x.count > 0);
    }, '', 'Could not count what waits');
    const rows = [
        ...groups.map(g => ({ key: g.kind as string, count: g.count, ...PROBLEMS[g.kind], link: to('payments', { problem: g.kind }) })),
        ...(extra.data ?? []),
    ];
    const total = rows.reduce((sum, r) => sum + r.count, 0);
    return (
        <section className="ov-panel ov-problems" aria-labelledby="ov-problems">
            <div className="ov-head"><h2 id="ov-problems">To sort out{total > 0 && <span className="ov-badge">{total}</span>}</h2></div>
            {total === 0 && !extra.loading && <p className="ov-none">{seesMoney ? 'Nothing. Every payment went through.' : 'Nothing waits for an answer.'}</p>}
            <ul>
                {rows.map(({ key, count, title, what, Icon, link }) => (
                    <li key={key}><Link to={link} state={state}><span className="ov-tile" aria-hidden><Icon /></span><span><b>{title}</b><small>{what}</small></span><strong>{count}</strong><LuChevronRight aria-hidden /></Link></li>
                ))}
            </ul>
        </section>
    );
}

/** What happened, after the name. The amount has its own column. */
function happened(item: LatestItem) {
    if (item.kind === 'PAYMENT') {
        if (item.purpose === 'DONATION') return 'Gave a donation';
        const forWhat = item.purpose === 'REGISTRATION' ? 'an entry' : item.purpose && PAID_FOR[item.purpose];
        return forWhat ? `Paid for ${forWhat}` : 'Paid';
    }
    const who = (item.riders ?? 1) > 1 ? ` with ${item.riders} riders` : '';
    return <>Registered for <CircuitName circuit={item.circuit} />{who}</>;
}

/** An entry paid within the hour arrives as two items and reads as one row; a later payment is news of its own. */
function joined(items: LatestItem[]) {
    const entries = new Map(items.filter(i => i.kind === 'ENTRY').map(i => [i.registrationId, i]));
    const paid = new Map<LatestItem, { amount: number; payment?: string | null }>();
    const rest = items.filter(i => {
        const entry = i.kind === 'PAYMENT' && i.purpose === 'REGISTRATION' ? entries.get(i.registrationId) : undefined;
        if (!entry || Date.parse(i.at) - Date.parse(entry.at) > HOUR_MS) return true;
        const before = paid.get(entry);
        // One payment is found by its own code, several by the rider they are for.
        paid.set(entry, { amount: (before?.amount ?? 0) + (i.amount ?? 0), payment: before ? i.registrationId : i.payment });
        return false;
    });
    return rest.map((item): { item: LatestItem; amount?: number | null; payment?: string | null } => ({ item, ...(item.kind === 'PAYMENT' ? { amount: item.amount, payment: item.payment } : paid.get(item)) }));
}

/** The rider, the raffle tickets or the donation behind a line. */
function aboutLink(item: LatestItem, to: LinkTo): string | null {
    if (item.registrationId) return to(`registrations/${item.registrationId}`);
    if (item.purpose === 'RAFFLE' && item.paymentId) return to('raffle', { search: item.paymentId });
    return item.donationId ? to('donations', { search: item.donationId }) : null;
}

function Latest({ first, year, riders, money, to, state }: { first: LatestItem[]; year: number | undefined; riders: boolean; money: boolean } & Links) {
    const [shown, setShown] = useState(LATEST_ROWS);
    const take = shown * ITEMS_PER_ROW;
    const more = useLoad(async () => (shown > LATEST_ROWS ? { take, items: (await adminApi.latest(year, take)).latest } : null), `latest|${year ?? ''}|${take}`, 'Could not load more activity');
    const rows = joined(more.data?.items ?? first);
    const busy = more.loading && shown > LATEST_ROWS;
    const hasMore = busy || rows.length > shown || (more.data !== null && more.data.items.length >= more.data.take);
    return (
        <section className="ov-panel" aria-labelledby="ov-latest">
            <div className="ov-head"><h2 id="ov-latest">Latest activity</h2></div>
            {rows.length === 0 && <p className="ov-none">{riders && money ? 'New entries and payments show here.' : riders ? 'New entries show here.' : 'New payments show here.'}</p>}
            <ol className="ov-latest">
                {rows.slice(0, shown).map(({ item, amount, payment }) => {
                    const name = item.name ? cap(item.name) : 'Someone';
                    const about = aboutLink(item, to);
                    return (
                        <li key={`${item.kind}${item.registrationId}${item.at}${item.name}`}>
                            {item.kind === 'ENTRY' ? <Avatar name={item.name} /> : <span className="ad-avatar" aria-hidden>{item.purpose === 'RAFFLE' ? <LuTicket /> : item.purpose === 'DONATION' ? <LuHeartHandshake /> : <LuWallet />}</span>}
                            <time dateTime={item.at}>{timeOrDay(item.at)}</time>
                            {about ? <Link className="ov-who" to={about} state={state}>{name}</Link> : <b className="ov-who">{name}</b>}
                            <span>{happened(item)}</span>
                            <span className="ov-amount">{amount ? payment ? <Link to={to('payments', { status: 'PAID', search: payment })} state={state} aria-label={`Payment of ${kes(amount)}, ${name}`}>{kes(amount)}</Link> : kes(amount) : ''}</span>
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
    const { admin, year, event } = useAdminShell();
    const [riders, money, messages] = [can(admin, 'registrations'), can(admin, 'money'), can(admin, 'messages')];
    const { data: d, error, reload } = useDashboard(year);
    const links: Links = { to: linksIn(year), state: { back: { to: `/admin${useLocation().search}`, label: 'the overview' } } };

    const ride = d && event?.date ? <RideDay date={event.date} places={event.riderCap} paid={riders ? d.summary?.registrations?.paid ?? 0 : undefined} {...links} /> : null;

    return (
        <>
            {error && <ErrorBanner message={error} onAction={reload} />}
            <div className="ad-page-head">
                <h1 className="ad-page-title">Overview</h1>
                {riders && <FindRider {...links} />}
            </div>
            {!d && !error && <p className="ov-none">Loading…</p>}
            {d && (
                <div className="ov">
                    <div className="ov-col">{riders && <Registrations d={d} {...links} />}{money && <Money d={d} {...links} />}{!riders && !money && ride}</div>
                    <div className="ov-col">{(riders || money) && ride}{(money || messages) && <Problems d={d} money={money} messages={messages} {...links} />}</div>
                    {(riders || money) && <Latest key={year} first={d.latest ?? []} year={year} riders={riders} money={money} {...links} />}
                    {riders && <Circuits d={d} {...links} />}
                </div>
            )}
        </>
    );
}
