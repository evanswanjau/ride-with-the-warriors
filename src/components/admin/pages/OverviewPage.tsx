import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDashboard } from '../hooks/useDashboard';
import { useAdminShell } from '../useAdminShell';
import Bars, { type BarRow } from '../ui/Bars';
import PageHeader from '../ui/PageHeader';
import RangeToggle from '../ui/RangeToggle';
import { StatusPill } from '../ui/StatusPill';
import { axisTick, rangeAxis, sliceRange, thousands, tooltipStyle, type ChartRange } from '../ui/chartRange';
import { ErrorBanner, TableHead, TableMessage } from '../ui/Feedback';
import { shortTime } from '../ui/format';

const RAFFLE_TARGET = 300;
const SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
const sizeOrder = (size: string) => { const i = SIZES.indexOf(size.toUpperCase()); return i < 0 ? SIZES.length : i; };

/** Payments and raffle tickets carry only a long id, and their title already says what they are. */
function entryOf(item: { type?: string; subtitle?: string }): string {
    if (item.type === 'PAYMENT') return 'Payment';
    if (item.type === 'RAFFLE') return 'Raffle';
    return (item.subtitle ?? '').split(' · ').filter(s => s.trim() && s.trim() !== '·').join(' · ') || '—';
}

function Stat({ label, value, note, late }: { label: string; value: string; note: string; late?: boolean }) {
    return (
        <div className="ad-kpi">
            <div className="ad-kpi-label">{label}</div>
            <div className="ad-kpi-value">{value}</div>
            <div className={`ad-kpi-trend${late ? ' down' : ''}`}>{note}</div>
        </div>
    );
}

function Panel({ title, value, action, children }: { title: string; value?: string; action?: ReactNode; children: ReactNode }) {
    return (
        <section className="ad-panel">
            <div className="ad-panel-head">
                <div>
                    <h2 className="ad-panel-title">{title}</h2>
                    {value && <div className="ad-panel-val">{value}</div>}
                </div>
                {action}
            </div>
            <div className="ad-panel-body">{children}</div>
        </section>
    );
}

export default function OverviewPage() {
    const navigate = useNavigate();
    const { year, riderCap } = useAdminShell();
    const { data: d, error, reload, totals: t } = useDashboard(year);
    const [range, setRange] = useState<ChartRange>('30d');

    // Cancelled entries are left out, so Paid and Pending add up to Registered.
    const registered = t.totalPaid + t.unpaid;
    const funnel: BarRow[] = d?.financials?.conversionFunnel ?? [];
    const circuits: BarRow[] = (d?.byCircuit ?? []).map(c => ({ label: c.name ?? '', count: c.value ?? 0 }));
    const kit: BarRow[] = (d?.demographics?.tshirtBreakdown ?? [])
        .map(r => ({ label: String(r.size ?? '?'), count: Number(r.count ?? 0) }))
        .sort((a, b) => sizeOrder(a.label) - sizeOrder(b.label));
    const genderData = d?.demographics?.genderBreakdown ?? [];
    const genders: BarRow[] = genderData.map(g => ({ label: g.label, count: g.count ?? 0 }));
    const women = genderData.find(g => g.label.toLowerCase() === 'female')?.pct ?? 0;
    const feed = d?.activityFeed ?? [];
    const none = <div className="ad-panel-note">No riders yet.</div>;

    return (
        <>
            {error && <ErrorBanner message={error} onAction={reload} />}
            <PageHeader title="Overview" />

            <div className="ad-kpi-grid ad-kpi-grid--four">
                <div className="ad-kpi ad-kpi--wide">
                    <div className="ad-kpi-label">Registered</div>
                    <div className="ad-kpi-value">{registered.toLocaleString()} {riderCap !== null && <small>of {riderCap.toLocaleString()}</small>}</div>
                    {riderCap !== null && (
                        <>
                            <div className="ad-progress"><div style={{ width: `${Math.min(100, (registered / riderCap) * 100)}%` }} /></div>
                            <div className="ad-kpi-trend">{Math.max(0, riderCap - t.totalPaid).toLocaleString()} places left. Only paid riders hold a place.</div>
                        </>
                    )}
                </div>
                <Stat label="Paid" value={t.totalPaid.toLocaleString()} note="Confirmed entries" />
                <Stat label="Pending" value={t.unpaid.toLocaleString()} note={`${t.staleUnpaid} over 48 hours`} late={t.staleUnpaid > 0} />
                <Stat label="Military" value={t.military.toLocaleString()} note="Confirmed riders" />
                <Stat label="Money today" value={t.today.toLocaleString()} note="KES, all payments" />
                <Stat label="Gross revenue" value={t.revenue.toLocaleString()} note="KES, with raffle" />
                <Stat label="Raffle tickets" value={t.rafflePaid.toLocaleString()} note={`KES ${t.raffleRevenue.toLocaleString()}`} />
            </div>

            <div className="ad-chart-2">
                <section className="ad-panel">
                    <div className="ad-panel-head" style={{ paddingBottom: 12 }}><h2 className="ad-panel-title">Recent activity</h2></div>
                    <div className="ad-table-wrap ad-table-wrap--tall">
                        <table className="ad-table ad-table--fit ad-table--activity">
                            <TableHead columns={['Activity', 'Entry', 'Time', 'Status']} />
                            <tbody>
                                {feed.length === 0 && <TableMessage colSpan={4}>No recent activity</TableMessage>}
                                {feed.map((item, i) => (
                                    <tr key={i} className="ad-tr">
                                        <td className="ad-td ad-strong">{item.title}</td>
                                        <td className="ad-td">{entryOf(item)}</td>
                                        <td className="ad-td ad-nowrap">{shortTime(item.date)}</td>
                                        <td className="ad-td">{item.status ? <StatusPill status={item.status} /> : '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                <Panel title="Needs attention">
                    <div className="ad-stack">
                        <div className="ad-stale"><span className="ad-stale-num">{t.staleUnpaid}</span> Unpaid for more than 48 hours</div>
                        <button className="ad-btn ad-btn-primary ad-btn-full" onClick={() => navigate(`/admin/registrations?status=UNPAID${year ? `&year=${year}` : ''}`)}>Review Now</button>
                        <div className="ad-insight"><strong>Raffle:</strong> {t.rafflePaid} sold, target {RAFFLE_TARGET}.</div>
                        <div className="ad-insight"><strong>Pace:</strong> {t.avgPerDay} a day over 30 days.</div>
                    </div>
                </Panel>
            </div>

            <div className="ad-chart-2">
                <Panel title="Daily revenue" value={`KES ${t.revenue.toLocaleString()}`} action={<RangeToggle value={range} onChange={setRange} />}>
                    <ResponsiveContainer width="100%" height={230}>
                        <AreaChart data={sliceRange(d?.dailyStats, range)} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                            <CartesianGrid vertical={false} stroke="var(--ad-border)" />
                            <XAxis dataKey="date" tick={axisTick} axisLine={false} tickLine={false} {...rangeAxis(range)} />
                            <YAxis tick={axisTick} axisLine={false} tickLine={false} allowDecimals={false} tickFormatter={thousands} />
                            <Tooltip contentStyle={tooltipStyle} />
                            <Area isAnimationActive={false} type="monotone" dataKey="revenue" name="Revenue (KES)" stroke="var(--ad-pl)" strokeWidth={2} fill="var(--ad-pl)" fillOpacity={0.07} dot={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </Panel>
                <Panel title="Conversion" value={`${t.convRate}%`}>
                    <div className="ad-stack">
                        <Bars rows={funnel} max={funnel[0]?.count} />
                        <div className="ad-insight">Share of all entries that are paid.</div>
                    </div>
                </Panel>
            </div>

            <div className="ad-chart-3">
                <Panel title="By circuit">{circuits.length ? <Bars rows={circuits} layout="stacked" /> : none}</Panel>
                <Panel title="Kit sizes">{kit.length ? <Bars rows={kit} layout="short" /> : none}</Panel>
                <Panel title="Gender split">
                    {genders.length ? (
                        <div className="ad-stack">
                            <Bars rows={genders} max={genders.reduce((sum, g) => sum + g.count, 0)} layout="stacked" />
                            <div className="ad-insight">{women}% are women.</div>
                        </div>
                    ) : none}
                </Panel>
            </div>
        </>
    );
}
