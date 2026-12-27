import { useState, type ReactNode } from 'react';
import { AiOutlineDollar, AiOutlineGift, AiOutlineTeam } from 'react-icons/ai';
import { Link, useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { AdminEvent } from '../../../adminTypes';
import { useDashboard } from '../hooks/useDashboard';
import { useAdminShell } from '../useAdminShell';
import Bars, { type BarRow } from '../ui/Bars';
import PageHeader from '../ui/PageHeader';
import RangeToggle from '../ui/RangeToggle';
import { StatusPill } from '../ui/StatusPill';
import { axisTick, rangeAxis, sliceRange, thousands, tooltipStyle, type ChartRange } from '../ui/chartRange';
import { ErrorBanner } from '../ui/Feedback';
import { kes, shortTime } from '../ui/format';

const RAFFLE_TARGET = 300;
const FEED_ROWS = 7;
const SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
const sizeOrder = (size: string) => { const i = SIZES.indexOf(size.toUpperCase()); return i < 0 ? SIZES.length : i; };
const RANGE_WORDS: Record<ChartRange, string> = { '7d': '7 days', '30d': '30 days', '6m': '6 months' };
const FEED_ICONS = { PAYMENT: AiOutlineDollar, RAFFLE: AiOutlineGift };
const DAY = 24 * 60 * 60 * 1000;

/** Payments and raffle tickets carry only a long id, and their title already says what they are. */
function entryOf(item: { type?: string; subtitle?: string }): string {
    if (item.type === 'PAYMENT') return 'Payment';
    if (item.type === 'RAFFLE') return 'Raffle';
    return (item.subtitle ?? '').split(' · ').filter(s => s.trim() && s.trim() !== '·').join(' · ') || 'Registration';
}

/** Dates are shown in Kenyan time, like the public site. */
const longDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { timeZone: 'Africa/Nairobi', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const dayMonth = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString('en-GB', { timeZone: 'Africa/Nairobi', day: 'numeric', month: 'short', year: 'numeric' }) : 'Not set');

/** "133 days to go", "Ride day is today", or "Ride finished". */
function countdown(date: string): string {
    const kenyaDay = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' });
    const days = Math.round((Date.parse(date.slice(0, 10)) - Date.parse(kenyaDay)) / DAY);
    if (days === 0) return 'Ride day is today';
    return days < 0 ? 'Ride finished' : `${days} ${days === 1 ? 'day' : 'days'} to go`;
}

function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
    return (
        <section className="ad-panel">
            <div className="ad-panel-head">
                <h2 className="ad-panel-title">{title}</h2>
                {action}
            </div>
            <div className="ad-panel-body">{children}</div>
        </section>
    );
}

function Figure({ label, value, note }: { label: string; value: string; note: string }) {
    return (
        <div className="ad-lead-fig">
            <div>{label}</div>
            <b>{value}</b>
            <div>{note}</div>
        </div>
    );
}

function KeyDates({ event }: { event: AdminEvent }) {
    const rows = [
        { label: 'Registration opens', date: event.registrationOpensAt },
        { label: 'Registration closes', date: event.registrationClosesAt },
        { label: 'Raffle opens', date: event.raffleOpensAt },
        { label: 'Raffle closes', date: event.raffleClosesAt },
        { label: 'Ride day', date: event.date },
    ];
    return (
        <dl className="ad-dates">
            {rows.map(r => <div key={r.label}><dt>{r.label}</dt><dd>{dayMonth(r.date)}</dd></div>)}
        </dl>
    );
}

export default function OverviewPage() {
    const navigate = useNavigate();
    const { year, event } = useAdminShell();
    const { data: d, error, reload, totals: t } = useDashboard(year);
    const [range, setRange] = useState<ChartRange>('30d');

    const yearSearch = year ? `?year=${year}` : '';
    const cap = event?.riderCap ?? null;
    // Cancelled entries are left out, so Paid and Pending add up to Registered.
    const registered = t.totalPaid + t.unpaid;
    const full = cap ?? Math.max(registered, 1);
    const days = sliceRange(d?.dailyStats, range);
    const taken = days.reduce((sum, r) => sum + Number(r.revenue ?? 0), 0);
    const circuits: BarRow[] = (d?.byCircuit ?? []).map(c => ({ label: c.name ?? '', count: c.value ?? 0 }));
    const kit: BarRow[] = (d?.demographics?.tshirtBreakdown ?? [])
        .map(r => ({ label: String(r.size ?? '?'), count: Number(r.count ?? 0) }))
        .sort((a, b) => sizeOrder(a.label) - sizeOrder(b.label));
    const genders: BarRow[] = (d?.demographics?.genderBreakdown ?? []).map(g => ({ label: g.label, count: g.count ?? 0 }));
    const genderTotal = genders.reduce((sum, g) => sum + g.count, 0);
    const feed = (d?.activityFeed ?? []).slice(0, FEED_ROWS);
    const breakdowns = [
        { title: 'Riders by circuit', rows: circuits, layout: 'stacked' as const },
        { title: 'Kit sizes', rows: kit, layout: 'short' as const },
    ].filter(b => b.rows.some(r => r.count > 0));

    return (
        <>
            {error && <ErrorBanner message={error} onAction={reload} />}
            <PageHeader title="Overview" />

            <section className="ad-lead">
                <div className="ad-lead-top">
                    <span>{event?.date ? longDate(event.date) : event?.name}</span>
                    {event?.date && <b>{countdown(event.date)}</b>}
                </div>
                <div className="ad-lead-main">
                    <div>
                        <div className="ad-lead-num">{t.totalPaid.toLocaleString()} <small>paid riders{cap !== null && ` of ${cap.toLocaleString()}`}</small></div>
                        <div className="ad-lead-bar">
                            <i style={{ width: `${Math.min(100, (t.totalPaid / full) * 100)}%` }} />
                            <i className="wait" style={{ width: `${Math.min(100, (t.unpaid / full) * 100)}%` }} />
                        </div>
                        <div className="ad-lead-key">
                            <span><i />{t.totalPaid.toLocaleString()} confirmed entries</span>
                            <span><i className="wait" />{t.unpaid.toLocaleString()} not paid yet</span>
                            {cap !== null && <span>{Math.max(0, cap - t.totalPaid).toLocaleString()} places left</span>}
                        </div>
                    </div>
                    <div className="ad-lead-figs">
                        <Figure label="Total money" value={kes(t.revenue)} note="Entries and raffle" />
                        <Figure label="Money today" value={kes(t.today)} note="All payments" />
                        <Figure label="Raffle tickets" value={t.rafflePaid.toLocaleString()} note={`${kes(t.raffleRevenue)} raised`} />
                        <Figure label="Military riders" value={t.military.toLocaleString()} note="Paid entries" />
                    </div>
                </div>
            </section>

            <div className="ad-chart-2">
                <Panel title="Money by day" action={<RangeToggle value={range} onChange={setRange} />}>
                    <div className="ad-chart-sum"><b>{kes(taken)}</b> in the last {RANGE_WORDS[range]}</div>
                    {taken > 0 ? (
                        <ResponsiveContainer width="100%" height={236}>
                            <BarChart data={days} margin={{ top: 8, right: 0, left: -8, bottom: 0 }} barCategoryGap={range === '6m' ? 1 : '22%'}>
                                <CartesianGrid vertical={false} stroke="var(--ad-border)" />
                                <XAxis dataKey="date" tick={axisTick} axisLine={false} tickLine={false} {...rangeAxis(range)} />
                                <YAxis tick={axisTick} axisLine={false} tickLine={false} allowDecimals={false} tickFormatter={thousands} />
                                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--ad-raised)' }} />
                                <Bar isAnimationActive={false} dataKey="revenue" name="Money (KES)" fill="var(--ad-pl)" radius={[3, 3, 0, 0]} maxBarSize={36} />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : <div className="ad-empty">No payments in the last {RANGE_WORDS[range]}.</div>}
                </Panel>

                <Panel title="Needs attention">
                    <div className="ad-stack">
                        {t.staleUnpaid > 0
                            ? <div className="ad-stale"><span className="ad-stale-num">{t.staleUnpaid}</span> Unpaid for more than 48 hours</div>
                            : <div className="ad-insight">No entry has been unpaid for more than 48 hours.</div>}
                        <button className={`ad-btn ad-btn-full${t.staleUnpaid > 0 ? ' ad-btn-primary' : ''}`} onClick={() => navigate(`/admin/registrations?status=UNPAID${year ? `&year=${year}` : ''}`)}>Review Now</button>
                        <div className="ad-goal">
                            <div><span>Raffle target</span><b>{t.rafflePaid} of {RAFFLE_TARGET}</b></div>
                            <div className="ad-progress"><div style={{ width: `${Math.min(100, (t.rafflePaid / RAFFLE_TARGET) * 100)}%` }} /></div>
                        </div>
                        <div className="ad-goal"><div><span>New entries a day</span><b>{t.avgPerDay}</b></div></div>
                    </div>
                </Panel>
            </div>

            <div className="ad-chart-2">
                <Panel title="Recent activity">
                    {feed.length === 0 && <div className="ad-empty">New entries, payments and raffle tickets show here.</div>}
                    <ul className="ad-feed">
                        {feed.map((item, i) => {
                            const Icon = FEED_ICONS[item.type as keyof typeof FEED_ICONS] ?? AiOutlineTeam;
                            return (
                                <li key={i}>
                                    <Icon className="ad-feed-icon" aria-hidden />
                                    <div><b>{item.title}</b><div className="ad-feed-sub">{entryOf(item)}</div></div>
                                    <div className="ad-feed-end">{item.status && <StatusPill status={item.status} />}<div className="ad-feed-sub">{shortTime(item.date)}</div></div>
                                </li>
                            );
                        })}
                    </ul>
                </Panel>
                <div className="ad-column">
                    {event && <Panel title="Key dates" action={<Link className="ad-link" to={`/admin/events${yearSearch}`}>Edit</Link>}><KeyDates event={event} /></Panel>}
                    {genderTotal > 0 && <Panel title="Women and men"><Bars rows={genders} layout="stacked" max={genderTotal} /></Panel>}
                </div>
            </div>

            {breakdowns.length > 0 && (
                <div className="ad-chart-2 ad-chart-2--even">
                    {breakdowns.map(b => <Panel key={b.title} title={b.title}><Bars rows={b.rows} layout={b.layout} /></Panel>)}
                </div>
            )}
        </>
    );
}
