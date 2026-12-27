import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DashboardData, DayStats } from '../../../adminTypes';
import { useDashboard } from '../hooks/useDashboard';
import { useAdminShell } from '../useAdminShell';
import Columns from '../ui/Columns';
import RangeToggle from '../ui/RangeToggle';
import { axisTick, dayLabel, sliceRange, thousands, tooltipStyle, type ChartRange } from '../ui/chartRange';
import { ErrorBanner, TableHead } from '../ui/Feedback';
import { cap, circuitShort, kes } from '../ui/format';
import { RAFFLE_TARGET } from './moneyFilters';

const SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
const sizeOrder = (size: string) => { const i = SIZES.indexOf(size.toUpperCase()); return i < 0 ? SIZES.length : i; };
const SOURCES: Record<string, string> = { REGISTRATION: 'Entries', RAFFLE: 'Raffle', DONATION: 'Donations', BIKE_HIRE: 'Bike hire' };
const AGES: Record<string, string> = { '<18': 'Under 18', '55+': 'Over 55' };
const RANGE_WORDS: Record<ChartRange, string> = { '7d': 'in the last 7 days', '30d': 'in the last 30 days', all: 'since opening' };
const STATUSES = [
    { key: 'paid', label: 'Paid', fill: 'var(--ad-mark)' },
    { key: 'unpaid', label: 'Not paid', fill: 'var(--ad-todo)' },
    { key: 'cancelled', label: 'Cancelled', fill: 'var(--ad-quiet)' },
] as const;

const sum = (days: DayStats[], key: keyof Omit<DayStats, 'day'>) => days.reduce((n, d) => n + d[key], 0);
const chartBox = { margin: { top: 6, right: 0, left: 0, bottom: 0 }, barCategoryGap: '18%' };

function DayCharts({ days, range }: { days: DayStats[]; range: ChartRange }) {
    const x = <XAxis dataKey="day" tick={axisTick} tickFormatter={dayLabel} axisLine={{ stroke: 'var(--ad-border2)' }} tickLine={false} interval="preserveStart" minTickGap={26} height={24} />;
    return (
        <>
            <section className="ov-panel" aria-labelledby="an-reg">
                <div className="ov-head">
                    <h2 id="an-reg">Registrations by day</h2>
                    <span>{sum(days, 'registrations').toLocaleString()} {RANGE_WORDS[range]}</span>
                </div>
                <ul className="an-key">
                    {STATUSES.map(s => <li key={s.key}><i style={{ background: s.fill }} />{s.label} <b>{sum(days, s.key).toLocaleString()}</b></li>)}
                </ul>
                <ResponsiveContainer width="100%" height={210}>
                    <BarChart data={days} {...chartBox}>
                        <CartesianGrid vertical={false} stroke="var(--ad-border)" />
                        {x}
                        <YAxis width={36} axisLine={false} tickLine={false} tick={axisTick} allowDecimals={false} tickCount={5} />
                        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--ad-raised)' }} labelFormatter={dayLabel} itemStyle={{ color: 'var(--ad-t1)' }} />
                        {STATUSES.map(s => <Bar key={s.key} isAnimationActive={false} dataKey={s.key} name={s.label} stackId="day" fill={s.fill} stroke="var(--ad-surface)" strokeWidth={1} maxBarSize={24} />)}
                    </BarChart>
                </ResponsiveContainer>
            </section>
            <section className="ov-panel" aria-labelledby="an-money">
                <div className="ov-head">
                    <h2 id="an-money">Money by day</h2>
                    <span>{kes(sum(days, 'revenue'))} {RANGE_WORDS[range]}</span>
                </div>
                <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={days} {...chartBox}>
                        <CartesianGrid vertical={false} stroke="var(--ad-border)" />
                        {x}
                        <YAxis width={36} axisLine={false} tickLine={false} tick={axisTick} allowDecimals={false} tickCount={4} tickFormatter={thousands} />
                        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--ad-raised)' }} labelFormatter={dayLabel} formatter={v => [kes(Number(v)), 'Received']} />
                        <Bar isAnimationActive={false} dataKey="revenue" fill="var(--ad-mark)" radius={[4, 4, 0, 0]} maxBarSize={24} />
                    </BarChart>
                </ResponsiveContainer>
            </section>
        </>
    );
}

/** The same days as the charts, as numbers, newest first. */
function DayTable({ days }: { days: DayStats[] }) {
    return (
        <div className="ov-panel an-days">
            <table className="ad-table ad-table--fit">
                <TableHead columns={['Day', 'Registered', 'Paid', 'Not paid', 'Cancelled', 'Money']} />
                <tbody>
                    {[...days].reverse().map(d => (
                        <tr key={d.day} className="ad-tr">
                            <td className="ad-td ad-strong">{dayLabel(d.day)}</td>
                            <td className="ad-td">{d.registrations}</td><td className="ad-td">{d.paid}</td><td className="ad-td">{d.unpaid}</td><td className="ad-td">{d.cancelled}</td>
                            <td className="ad-td">{kes(d.revenue)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function Circuits({ d }: { d: DashboardData }) {
    const rows = d.circuits ?? [];
    const most = Math.max(1, ...rows.map(c => c.riders));
    return (
        <section className="ov-panel" aria-labelledby="an-circuits">
            <div className="ov-head"><h2 id="an-circuits">Circuits</h2><span>Paid riders and entry money</span></div>
            {rows.length === 0 && <p className="ov-none">No paid riders yet.</p>}
            <ul className="an-rows">
                {rows.map(c => (
                    <li key={c.id}>
                        <span><b>{circuitShort(c.title)}</b>{c.distanceKm !== null && ` ${c.distanceKm} km`}</span>
                        <b>{c.riders.toLocaleString()}</b>
                        <span>{kes(c.revenue)}</span>
                        <i style={{ width: `${(c.riders / most) * 100}%` }} />
                    </li>
                ))}
            </ul>
        </section>
    );
}

function Sources({ d }: { d: DashboardData }) {
    const rows = d.money?.bySource ?? [];
    const sold = d.summary?.raffle?.paid ?? 0;
    return (
        <section className="ov-panel" aria-labelledby="an-sources">
            <div className="ov-head"><h2 id="an-sources">Where the money came from</h2></div>
            <table className="an-money">
                <thead><tr><th>For</th><th>Payments</th><th>Amount</th></tr></thead>
                <tbody>{rows.map(r => <tr key={r.purpose ?? 'other'}><td>{SOURCES[r.purpose ?? ''] ?? 'Other'}</td><td>{r.payments.toLocaleString()}</td><td>{kes(r.amount)}</td></tr>)}</tbody>
                <tfoot><tr><td>Total</td><td>{(d.money?.payments ?? 0).toLocaleString()}</td><td>{kes(d.money?.amount)}</td></tr></tfoot>
            </table>
            <div className="an-raffle">
                <span>Raffle tickets sold</span><b>{sold} of {RAFFLE_TARGET}</b>
                <div className="an-split"><i style={{ width: `${Math.min(100, (sold / RAFFLE_TARGET) * 100)}%` }} /></div>
            </div>
        </section>
    );
}

/** Two groups that make up all paid riders, as one line. */
function Split({ parts }: { parts: { label: string; count: number }[] }) {
    const all = Math.max(1, parts.reduce((n, p) => n + p.count, 0));
    return (
        <div className="an-pair">
            <div className="an-split">{parts.map((p, i) => <i key={p.label} className={i ? 'second' : ''} style={{ width: `${(p.count / all) * 100}%` }} />)}</div>
            {parts.map(p => <span key={p.label}>{p.label} <b>{p.count.toLocaleString()}</b> ({Math.round((p.count / all) * 100)}%)</span>)}
        </div>
    );
}

function Riders({ d }: { d: DashboardData }) {
    const count = (label: string) => d.demographics?.genderBreakdown?.find(g => g.label === label)?.count ?? 0;
    const kit = [...(d.demographics?.tshirtBreakdown ?? [])].sort((a, b) => sizeOrder(a.size) - sizeOrder(b.size));
    const others = (d.demographics?.genderBreakdown ?? []).filter(g => !['Female', 'Male'].includes(g.label));
    return (
        <div className="an-riders">
            <section className="ov-panel" aria-labelledby="an-kit">
                <div className="ov-head"><h2 id="an-kit">Kit sizes to order</h2></div>
                <Columns rows={kit.map(k => ({ label: k.size, count: k.count }))} />
            </section>
            <section className="ov-panel" aria-labelledby="an-age">
                <div className="ov-head"><h2 id="an-age">Ages</h2></div>
                <Columns rows={(d.ageDistribution ?? []).map(a => ({ label: AGES[a.band] ?? a.band.replace('-', ' to '), count: a.count }))} />
            </section>
            <section className="ov-panel" aria-labelledby="an-who">
                <div className="ov-head"><h2 id="an-who">Who is riding</h2></div>
                <Split parts={[{ label: 'Men', count: count('Male') }, { label: 'Women', count: count('Female') }, ...others.map(o => ({ label: cap(o.label), count: o.count ?? 0 }))]} />
                <Split parts={(d.demographics?.militaryBreakdown ?? []).map(m => ({ label: m.label, count: m.count ?? 0 })).reverse()} />
            </section>
        </div>
    );
}

function Hours({ d }: { d: DashboardData }) {
    const hours = (d.hourlyIntensity ?? []).map(h => ({ ...h, hour: Number(h.hour.slice(0, 2)) }));
    const clock = (h: unknown) => { const n = Number(h); return `${n % 12 || 12} ${n < 12 ? 'AM' : 'PM'}`; };
    return (
        <section className="ov-panel" aria-labelledby="an-hours">
            <div className="ov-head"><h2 id="an-hours">Time of day people register</h2><span>All registrations this year, Kenyan time</span></div>
            <ResponsiveContainer width="100%" height={140}>
                <BarChart data={hours} {...chartBox}>
                    <CartesianGrid vertical={false} stroke="var(--ad-border)" />
                    <XAxis dataKey="hour" tick={axisTick} tickFormatter={clock} axisLine={{ stroke: 'var(--ad-border2)' }} tickLine={false} interval={2} height={24} />
                    <YAxis width={36} axisLine={false} tickLine={false} tick={axisTick} allowDecimals={false} tickCount={4} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--ad-raised)' }} labelFormatter={clock} />
                    <Bar isAnimationActive={false} dataKey="registrations" name="Registrations" fill="var(--ad-mark)" radius={[4, 4, 0, 0]} maxBarSize={24} />
                </BarChart>
            </ResponsiveContainer>
        </section>
    );
}

export default function AnalyticsPage() {
    const { year } = useAdminShell();
    const { data: d, error, reload } = useDashboard(year);
    const [range, setRange] = useState<ChartRange>('all');
    const [numbers, setNumbers] = useState(false);
    const days = sliceRange(d?.dailyStats, range);

    return (
        <>
            {error && <ErrorBanner message={error} onAction={reload} />}
            <div className="ad-page-head">
                <h1 className="ad-page-title">Analytics</h1>
                <div className="an-tools">
                    <button className="ad-link an-numbers" onClick={() => setNumbers(!numbers)}>{numbers ? 'Show days as charts' : 'Show days as numbers'}</button>
                    <RangeToggle value={range} onChange={setRange} />
                </div>
            </div>
            {!d && !error && <p className="ov-none">Loading…</p>}
            {d && (
                <div className="an">
                    <div className="an-col">
                        {days.length === 0 ? <p className="ov-none">No registrations or payments yet.</p>
                            : numbers ? <DayTable days={days} /> : <DayCharts days={days} range={range} />}
                    </div>
                    <div className="an-col">
                        <Circuits d={d} />
                        <Sources d={d} />
                    </div>
                    <Riders d={d} />
                    <Hours d={d} />
                </div>
            )}
        </>
    );
}
