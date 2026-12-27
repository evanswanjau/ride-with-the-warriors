import { useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDashboard } from '../hooks/useDashboard';
import { useAdminShell } from '../useAdminShell';
import Bars from '../ui/Bars';
import PageHeader from '../ui/PageHeader';
import RangeToggle from '../ui/RangeToggle';
import { axisTick, legendStyle, rangeAxis, sliceRange, thousands, tooltipStyle, type ChartRange } from '../ui/chartRange';
import { ErrorBanner } from '../ui/Feedback';

const RAFFLE_TARGET = 300;
const chartProps = { margin: { top: 8, right: 8, left: -12, bottom: 0 } };

/** Legend words in the text colour; the mark beside them carries the series colour. */
const legendText = (value: string) => <span style={{ color: 'var(--ad-t2)' }}>{value}</span>;

export default function AnalyticsPage() {
    const { year } = useAdminShell();
    const { data: d, error, reload, totals: t } = useDashboard(year);
    const [regRange, setRegRange] = useState<ChartRange>('30d');
    const [statusRange, setStatusRange] = useState<ChartRange>('30d');

    return (
        <>
            {error && <ErrorBanner message={error} onAction={reload} />}
            <PageHeader title="Analytics" />

            <div className="ad-panel">
                <div className="ad-panel-head">
                    <div>
                        <div className="ad-panel-title">Registrations and paid</div>
                    </div>
                    <RangeToggle value={regRange} onChange={setRegRange} />
                </div>
                <div className="ad-panel-body">
                    <ResponsiveContainer width="100%" height={240}>
                        <ComposedChart data={sliceRange(d?.dailyStats, regRange)} {...chartProps}>
                            <CartesianGrid vertical={false} stroke="var(--ad-border)" />
                            <XAxis dataKey="date" tick={axisTick} axisLine={false} tickLine={false} {...rangeAxis(regRange)} />
                            <YAxis axisLine={false} tickLine={false} tick={axisTick} allowDecimals={false} />
                            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--ad-raised)' }} />
                            <Legend wrapperStyle={legendStyle} formatter={legendText} />
                            <Bar isAnimationActive={false} dataKey="registrations" fill="var(--ad-chart2)" maxBarSize={12} radius={[3, 3, 0, 0]} name="Registrations" />
                            <Line isAnimationActive={false} type="monotone" dataKey="paid" stroke="var(--ad-pl)" strokeWidth={2} dot={false} name="Paid" />
                        </ComposedChart>
                    </ResponsiveContainer>
                    {/* Money has its own chart: one scale per chart. */}
                    <div className="ad-kpi-label" style={{ margin: '14px 0 4px' }}>Revenue (KES)</div>
                    <ResponsiveContainer width="100%" height={130}>
                        <AreaChart data={sliceRange(d?.dailyStats, regRange)} {...chartProps}>
                            <CartesianGrid vertical={false} stroke="var(--ad-border)" />
                            <XAxis dataKey="date" tick={axisTick} axisLine={false} tickLine={false} {...rangeAxis(regRange)} />
                            <YAxis axisLine={false} tickLine={false} tick={axisTick} allowDecimals={false} tickFormatter={thousands} />
                            <Tooltip contentStyle={tooltipStyle} />
                            <Area isAnimationActive={false} type="monotone" dataKey="revenue" stroke="var(--ad-pl)" strokeWidth={2} fill="var(--ad-pl)" fillOpacity={0.07} dot={false} name="Revenue (KES)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="ad-chart-2">
                <div className="ad-panel">
                    <div className="ad-panel-head">
                        <div className="ad-panel-title">Status by day</div>
                        <RangeToggle value={statusRange} onChange={setStatusRange} />
                    </div>
                    <div className="ad-panel-body">
                        <ResponsiveContainer width="100%" height={220}>
                            <AreaChart data={sliceRange(d?.statusTrend, statusRange)} {...chartProps}>
                                <CartesianGrid vertical={false} stroke="var(--ad-border)" />
                                <XAxis dataKey="date" tick={axisTick} axisLine={false} tickLine={false} {...rangeAxis(statusRange)} />
                                <YAxis axisLine={false} tickLine={false} tick={axisTick} allowDecimals={false} />
                                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--ad-raised)' }} />
                                <Legend wrapperStyle={legendStyle} formatter={legendText} />
                                <Area isAnimationActive={false} type="monotone" dataKey="paid" stroke="var(--ad-pl)" strokeWidth={2} fill="var(--ad-pl)" fillOpacity={0.07} dot={false} name="Paid" />
                                <Area isAnimationActive={false} type="monotone" dataKey="unpaid" stroke="var(--ad-chart-wait)" strokeWidth={2} fill="none" strokeDasharray="6 3" dot={false} name="Unpaid" />
                                <Area isAnimationActive={false} type="monotone" dataKey="cancelled" stroke="var(--ad-red)" strokeWidth={2} fill="none" dot={false} name="Cancelled" strokeDasharray="2 3" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="ad-panel">
                    <div className="ad-panel-head"><div className="ad-panel-title">Registrations by hour</div></div>
                    <div className="ad-panel-body">
                        <ResponsiveContainer width="100%" height={220}>
                            <BarChart data={d?.hourlyIntensity || []} {...chartProps}>
                                <CartesianGrid vertical={false} stroke="var(--ad-border)" />
                                <XAxis dataKey="hour" tick={axisTick} axisLine={false} tickLine={false} interval={3} />
                                <YAxis axisLine={false} tickLine={false} tick={axisTick} allowDecimals={false} />
                                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--ad-raised)' }} />
                                <Bar isAnimationActive={false} dataKey="registrations" name="Registrations" fill="var(--ad-pl)" radius={[3, 3, 0, 0]} maxBarSize={10} />
                            </BarChart>
                        </ResponsiveContainer>
                        <div className="ad-insight" style={{ marginTop: 12 }}>All registrations of this year, by hour of day.</div>
                    </div>
                </div>
            </div>

            <div className="ad-chart-3">
                <div className="ad-panel">
                    <div className="ad-panel-head"><div className="ad-panel-title">Age</div></div>
                    <div className="ad-panel-body">
                        <Bars rows={(d?.ageDistribution ?? []).map(a => ({ label: a.band, count: a.count }))} />
                        <div className="ad-insight" style={{ marginTop: 12 }}>Paid riders, by date of birth.</div>
                    </div>
                </div>

                <div className="ad-panel">
                    <div className="ad-panel-head"><div className="ad-panel-title">Revenue by circuit</div></div>
                    <div className="ad-panel-body">
                        {d?.revenueByCircuit?.length
                            ? <Bars layout="stacked" rows={d.revenueByCircuit.map(c => ({ label: `${c.name} (KES)`, count: c.value ?? 0 }))} />
                            : <div className="ad-panel-note">No revenue yet.</div>}
                    </div>
                </div>

                <div className="ad-panel">
                    <div className="ad-panel-head">
                        <div>
                            <div className="ad-panel-title">Raffle tickets</div>
                            <div className="ad-panel-val">{t.rafflePaid} / {RAFFLE_TARGET}</div>
                        </div>
                    </div>
                    <div className="ad-panel-body">
                        <div className="ad-progress" style={{ marginBottom: 16 }}><div style={{ width: `${Math.min(100, (t.rafflePaid / RAFFLE_TARGET) * 100)}%` }} /></div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {[
                                { l: 'Paid', v: t.rafflePaid },
                                { l: 'Unpaid', v: t.raffleUnpaid },
                                { l: 'Target', v: RAFFLE_TARGET },
                                { l: 'Revenue', v: `KES ${t.raffleRevenue.toLocaleString()}` },
                            ].map(r => (
                                <div key={r.l} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--ad-border)', paddingBottom: 8 }}>
                                    <span className="ad-panel-note">{r.l}</span><b className="ad-strong">{r.v}</b>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
