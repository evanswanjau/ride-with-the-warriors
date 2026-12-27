import { Link } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DashboardData, LatestItem, PaymentProblem, ProblemKind } from '../../../adminTypes';
import { useDashboard } from '../hooks/useDashboard';
import { useAdminShell } from '../useAdminShell';
import { axisTick, dayLabel, sliceRange, thousands, tooltipStyle } from '../ui/chartRange';
import { ErrorBanner } from '../ui/Feedback';
import { cap, circuitShort, kes as plainKes, rideDay, timeOrDay } from '../ui/format';

/** Kept on one line inside a sentence. */
const kes = (n: number | null | undefined) => plainKes(n).replace(' ', '\u00a0');
const LATEST_ROWS = 12;
/** Most urgent first: money already taken, then people who tried, then people who did not answer. */
const PROBLEMS: Record<ProblemKind, { title: string; todo: string; rows: number }> = {
    FLAGGED: { title: 'Money does not match', todo: 'We have their money. Decide what to do.', rows: 4 },
    FAILED: { title: 'Did not go through', todo: 'They tried to pay. No money came in.', rows: 4 },
    EXPIRED: { title: 'No answer from M-Pesa', todo: 'The prompt was sent and nothing came back.', rows: 3 },
};
const PAID_FOR: Record<string, string> = { RAFFLE: 'raffle tickets', DONATION: 'donation', BIKE_HIRE: 'bike hire' };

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

function ProblemRow({ p, to }: { p: PaymentProblem; to: LinkTo }) {
    const name = p.name ? cap(p.name) : 'No name given';
    return (
        <tr>
            <td className="ov-who">{p.registrationId ? <Link to={to('registrations', { rider: p.registrationId })}>{name}</Link> : name}</td>
            <td className="ov-what">{p.reason}{p.purpose && PAID_FOR[p.purpose] && <small>{PAID_FOR[p.purpose]}</small>}</td>
            <td className="ov-amount">{kes(p.amount)}</td>
            <td className="ov-phone">{p.phone ? <a href={`tel:+${p.phone.replace(/\D/g, '')}`}>{p.phone}</a> : 'No phone'}</td>
            <td className="ov-when">{timeOrDay(p.createdAt)}</td>
        </tr>
    );
}

function Problems({ d, to }: { d: DashboardData; to: LinkTo }) {
    const groups = (d.paymentProblems ?? []).filter(g => g.count > 0);
    const total = groups.reduce((sum, g) => sum + g.count, 0);
    return (
        <section className="ov-problems" aria-labelledby="ov-problems">
            <div className="ov-head">
                <h2 id="ov-problems">{total > 0 ? `${total} payment ${total === 1 ? 'problem' : 'problems'} to sort out` : 'Payment problems'}</h2>
                {total > 0 && <Link className="ad-link" to={to('payments', { problem: 'ALL' })}>See all {total}</Link>}
            </div>
            {total === 0 && <p className="ov-none">None. Every payment went through or was paid on a later try.</p>}
            {total > 0 && (
                <table>
                    {groups.map(g => (
                        <tbody key={g.kind}>
                            <tr className="ov-group">
                                <th colSpan={4} scope="rowgroup"><b>{PROBLEMS[g.kind].title}</b> <span>{PROBLEMS[g.kind].todo}</span></th>
                                <td><Link className="ad-link" to={to('payments', { problem: g.kind })} aria-label={`${PROBLEMS[g.kind].title}: see all ${g.count}`}>All {g.count}</Link></td>
                            </tr>
                            {g.rows.slice(0, PROBLEMS[g.kind].rows).map(p => <ProblemRow key={p.id} p={p} to={to} />)}
                        </tbody>
                    ))}
                </table>
            )}
        </section>
    );
}

/** What happened, as a sentence after the name. */
function happened(item: LatestItem, paid?: LatestItem): string {
    if (item.kind === 'PAYMENT') {
        const forWhat = item.purpose && PAID_FOR[item.purpose];
        return `paid ${kes(item.amount)}${forWhat ? ` for ${item.purpose === 'DONATION' ? 'a donation' : forWhat}` : ''}`;
    }
    const who = (item.riders ?? 1) > 1 ? ` with ${item.riders} riders` : '';
    return `registered for ${circuitShort(item.circuit)}${who}${paid ? `, paid ${kes(paid.amount)}` : ''}`;
}

/** An entry and its payment arrive as two items; they read as one line. */
function joined(items: LatestItem[]) {
    const paidFor = new Map(items.filter(i => i.kind === 'PAYMENT' && i.purpose === 'REGISTRATION' && i.registrationId).map(i => [i.registrationId, i]));
    const entries = new Set(items.filter(i => i.kind === 'ENTRY').map(i => i.registrationId));
    return items
        .filter(i => !(i.kind === 'PAYMENT' && i.purpose === 'REGISTRATION' && entries.has(i.registrationId)))
        .map(item => ({ item, paid: item.kind === 'ENTRY' ? paidFor.get(item.registrationId) : undefined }));
}

function Latest({ d, to }: { d: DashboardData; to: LinkTo }) {
    const rows = joined(d.latest ?? []).slice(0, LATEST_ROWS);
    return (
        <section aria-labelledby="ov-latest">
            <div className="ov-head"><h2 id="ov-latest">Latest activity</h2></div>
            {rows.length === 0 && <p className="ov-none">New entries and payments show here.</p>}
            <ol className="ov-latest">
                {rows.map(({ item, paid }, i) => {
                    const name = item.name ? cap(item.name) : 'Someone';
                    return (
                        <li key={i}>
                            <time dateTime={item.at}>{timeOrDay(item.at)}</time>
                            <span>{item.registrationId ? <Link to={to('registrations', { rider: item.registrationId })}>{name}</Link> : <b>{name}</b>} {happened(item, paid)}</span>
                        </li>
                    );
                })}
            </ol>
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
                    <div className="ov-col">
                        <section aria-labelledby="ov-reg">
                            <div className="ov-head">
                                <h2 id="ov-reg">Registrations</h2>
                                {places && <span>{Math.max(0, places - (d.summary?.registrations?.paid ?? 0)).toLocaleString()} of {places.toLocaleString()} places left</span>}
                            </div>
                            <RegistrationCounts d={d} to={to} />
                        </section>
                        <Problems d={d} to={to} />
                    </div>
                    <div className="ov-col">
                        <section aria-labelledby="ov-money">
                            <div className="ov-head"><h2 id="ov-money">Money received</h2><span>By day, last 30 days</span></div>
                            <Money d={d} to={to} />
                        </section>
                        <Latest d={d} to={to} />
                    </div>
                </div>
            )}
        </>
    );
}
