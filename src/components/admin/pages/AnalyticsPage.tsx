import { Link, useLocation } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DashboardData, DayStats } from '../../../adminTypes';
import { useDashboard } from '../hooks/useDashboard';
import { useUrlFilters } from '../hooks/useUrlFilters';
import { linksIn, type LinkTo } from '../links';
import { useAdminShell } from '../useAdminShell';
import type { Back } from '../ui/BackLink';
import Columns from '../ui/Columns';
import RangeToggle from '../ui/RangeToggle';
import { axisTick, dayLabel, sliceRange, thousands, tooltipStyle, type ChartRange } from '../ui/chartRange';
import { ErrorBanner, TableHead } from '../ui/Feedback';
import { cap, circuitShort, kes } from '../ui/format';
import { RAFFLE_TARGET } from './moneyFilters';

const SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
const sizeOrder = (size: string) => { const i = SIZES.indexOf(size.toUpperCase()); return i < 0 ? SIZES.length : i; };
/** `purpose` finds the payments; `page` shows what they were for. */
const SOURCES: Record<string, { label: string; purpose: string; page: string; filters: Record<string, string> }> = {
    REGISTRATION: { label: 'Entries', purpose: 'registration', page: 'registrations', filters: { status: 'PAID', place: 'PAID' } },
    RAFFLE: { label: 'Raffle', purpose: 'raffle', page: 'raffle', filters: { status: 'PAID' } },
    DONATION: { label: 'Donations', purpose: 'donation', page: 'donations', filters: { status: 'PAID' } },
    BIKE_HIRE: { label: 'Bike hire', purpose: 'bike', page: 'bike-hires', filters: {} },
};
const AGES: Record<string, string> = { '<18': 'Under 18', '55+': 'Over 55' };
const RANGE_WORDS: Record<ChartRange, string> = { '7d': 'in the last 7 days', '30d': 'in the last 30 days', all: 'since opening' };
/** Riders with a place, as most numbers here count them: paid, free or confirmed by hand. */
const PLACE = { status: 'PAID' };
const STATUSES = [
    { key: 'paid', status: 'PAID', label: 'Paid', fill: 'var(--ad-mark)' },
    { key: 'unpaid', status: 'UNPAID', label: 'Not paid', fill: 'var(--ad-todo)' },
    { key: 'cancelled', status: 'CANCELLED', label: 'Cancelled', fill: 'var(--ad-quiet)' },
] as const;

const sum = (days: DayStats[], key: keyof Omit<DayStats, 'day'>) => days.reduce((n, d) => n + d[key], 0);
const chartBox = { margin: { top: 6, right: 0, left: 0, bottom: 0 }, barCategoryGap: '18%' };

/** Links to the other pages; each takes `state` along, so that page can come back here. */
interface Links {
    to: LinkTo;
    state: { back: Back };
}

/** A number that opens what it counts; plain when there is nothing to open. */
function Num({ n, text, to, state }: { n: number; text?: string; to: string } & Omit<Links, 'to'>) {
    const shown = text ?? n.toLocaleString();
    return n > 0 ? <Link className="an-num" to={to} state={state}>{shown}</Link> : <>{shown}</>;
}

function DayCharts({ days, range, to, state }: { days: DayStats[]; range: ChartRange } & Links) {
    const during = { from: days[0].day, to: days.at(-1)!.day };
    const x = <XAxis dataKey="day" tick={axisTick} tickFormatter={dayLabel} axisLine={{ stroke: 'var(--ad-border2)' }} tickLine={false} interval="preserveStart" minTickGap={26} height={24} />;
    return (
        <>
            <section className="ov-panel" aria-labelledby="an-reg">
                <div className="ov-head">
                    <h2 id="an-reg">Registrations by day</h2>
                    <span><Num n={sum(days, 'registrations')} to={to('registrations', during)} state={state} /> {RANGE_WORDS[range]}</span>
                </div>
                <ul className="an-key">
                    {STATUSES.map(s => <li key={s.key}><i style={{ background: s.fill }} />{s.label} <b><Num n={sum(days, s.key)} to={to('registrations', { status: s.status, ...during })} state={state} /></b></li>)}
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
                    <span><Num n={sum(days, 'revenue')} text={kes(sum(days, 'revenue'))} to={to('payments', { status: 'PAID', ...during })} state={state} /> {RANGE_WORDS[range]}</span>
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
function DayTable({ days, to, state }: { days: DayStats[] } & Links) {
    return (
        <div className="ov-panel an-days">
            <table className="ad-table ad-table--fit">
                <TableHead columns={['Day', 'Registered', 'Paid', 'Not paid', 'Cancelled', 'Money']} />
                <tbody>
                    {[...days].reverse().map(d => {
                        const on = { from: d.day, to: d.day };
                        return (
                            <tr key={d.day} className="ad-tr">
                                <td className="ad-td ad-strong">{dayLabel(d.day)}</td>
                                <td className="ad-td"><Num n={d.registrations} to={to('registrations', on)} state={state} /></td>
                                {STATUSES.map(s => <td key={s.key} className="ad-td"><Num n={d[s.key]} to={to('registrations', { status: s.status, ...on })} state={state} /></td>)}
                                <td className="ad-td"><Num n={d.revenue} text={kes(d.revenue)} to={to('payments', { status: 'PAID', ...on })} state={state} /></td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function Circuits({ d, to, state }: { d: DashboardData } & Links) {
    const rows = d.circuits ?? [];
    const most = Math.max(1, ...rows.map(c => c.riders));
    return (
        <section className="ov-panel" aria-labelledby="an-circuits">
            <div className="ov-head"><h2 id="an-circuits">Circuits</h2><span>Paid riders and entry money</span></div>
            {rows.length === 0 && <p className="ov-none">No paid riders yet.</p>}
            <ul className="an-rows">
                {rows.map(c => (
                    <li key={c.id}>
                        <span><Link className="an-go" to={to('registrations', { ...PLACE, circuit: c.id })} state={state}>{circuitShort(c.title)}</Link>{c.distanceKm !== null && ` ${c.distanceKm} km`}</span>
                        <b>{c.riders.toLocaleString()}</b>
                        <span>{kes(c.revenue)}</span>
                        <i style={{ width: `${(c.riders / most) * 100}%` }} />
                    </li>
                ))}
            </ul>
        </section>
    );
}

function Sources({ d, to, state }: { d: DashboardData } & Links) {
    const rows = d.money?.bySource ?? [];
    const sold = d.summary?.raffle?.paid ?? 0;
    const row = ({ purpose, payments, amount }: (typeof rows)[number]) => {
        const source = SOURCES[purpose ?? ''];
        if (!source) return <tr key={purpose ?? 'other'}><td>Other</td><td>{payments.toLocaleString()}</td><td>{kes(amount)}</td></tr>;
        const paid = to('payments', { status: 'PAID', purpose: source.purpose });
        return <tr key={purpose}><td><Link className="an-num" to={to(source.page, source.filters)} state={state}>{source.label}</Link></td><td><Num n={payments} to={paid} state={state} /></td><td><Num n={amount} text={kes(amount)} to={paid} state={state} /></td></tr>;
    };
    return (
        <section className="ov-panel" aria-labelledby="an-sources">
            <div className="ov-head"><h2 id="an-sources">Where the money came from</h2></div>
            <table className="an-money">
                <thead><tr><th>For</th><th>Payments</th><th>Amount</th></tr></thead>
                <tbody>{rows.map(row)}</tbody>
                <tfoot><tr><td>Total</td><td><Num n={d.money?.payments ?? 0} to={to('payments', { status: 'PAID' })} state={state} /></td><td><Num n={d.money?.amount ?? 0} text={kes(d.money?.amount)} to={to('payments', { status: 'PAID' })} state={state} /></td></tr></tfoot>
            </table>
            <div className="an-raffle">
                <span>Raffle tickets sold</span><b><Num n={sold} text={`${sold.toLocaleString()} of ${RAFFLE_TARGET}`} to={to('raffle', { status: 'PAID' })} state={state} /></b>
                <div className="an-split"><i style={{ width: `${Math.min(100, (sold / RAFFLE_TARGET) * 100)}%` }} /></div>
            </div>
        </section>
    );
}

/** Two groups that make up all paid riders, as one line. */
function Split({ parts, state }: { parts: { label: string; count: number; to: string }[]; state: Links['state'] }) {
    const all = Math.max(1, parts.reduce((n, p) => n + p.count, 0));
    return (
        <div className="an-pair">
            <div className="an-split">{parts.map((p, i) => <i key={p.label} className={i ? 'second' : ''} style={{ width: `${(p.count / all) * 100}%` }} />)}</div>
            {parts.map(p => <span key={p.label}>{p.label} <b><Num n={p.count} to={p.to} state={state} /></b> ({Math.round((p.count / all) * 100)}%)</span>)}
        </div>
    );
}

function Riders({ d, to, state }: { d: DashboardData } & Links) {
    const riders = (filters: Record<string, string>) => to('registrations', { ...PLACE, ...filters });
    const count = (label: string) => d.demographics?.genderBreakdown?.find(g => g.label === label)?.count ?? 0;
    const kit = [...(d.demographics?.tshirtBreakdown ?? [])].sort((a, b) => sizeOrder(a.size) - sizeOrder(b.size));
    const others = (d.demographics?.genderBreakdown ?? []).filter(g => !['Female', 'Male'].includes(g.label));
    return (
        <div className="an-riders">
            <section className="ov-panel" aria-labelledby="an-kit">
                <div className="ov-head"><h2 id="an-kit">Kit sizes to order</h2></div>
                <Columns state={state} rows={kit.map(k => ({ label: k.size, count: k.count, to: riders({ kit: k.size }) }))} />
            </section>
            <section className="ov-panel" aria-labelledby="an-age">
                <div className="ov-head"><h2 id="an-age">Ages</h2></div>
                <Columns state={state} rows={(d.ageDistribution ?? []).map(a => ({ label: AGES[a.band] ?? a.band.replace('-', ' to '), count: a.count, to: riders({ age: a.band }) }))} />
            </section>
            <section className="ov-panel" aria-labelledby="an-who">
                <div className="ov-head"><h2 id="an-who">Who is riding</h2></div>
                <Split state={state} parts={[{ label: 'Men', count: count('Male'), to: riders({ gender: 'male' }) }, { label: 'Women', count: count('Female'), to: riders({ gender: 'female' }) }, ...others.map(o => ({ label: cap(o.label), count: o.count ?? 0, to: riders({ gender: o.label.toLowerCase() }) }))]} />
                <Split state={state} parts={(d.demographics?.militaryBreakdown ?? []).map(m => ({ label: m.label, count: m.count ?? 0, to: riders({ military: String(m.label === 'Military') }) })).reverse()} />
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
    // In the address, so coming back from a list shows the same days.
    const url = useUrlFilters();
    const range: ChartRange = url.get('days') === '7d' ? '7d' : url.get('days') === '30d' ? '30d' : 'all';
    const numbers = !!url.get('numbers');
    const links: Links = { to: linksIn(year), state: { back: { to: `/admin/analytics${useLocation().search}`, label: 'analytics' } } };
    const days = sliceRange(d?.dailyStats, range);

    return (
        <>
            {error && <ErrorBanner message={error} onAction={reload} />}
            <div className="ad-page-head">
                <h1 className="ad-page-title">Analytics</h1>
                <div className="an-tools">
                    <button className="ad-link an-numbers" onClick={() => url.set({ numbers: numbers ? '' : '1' })}>{numbers ? 'Show days as charts' : 'Show days as numbers'}</button>
                    <RangeToggle value={range} onChange={r => url.set({ days: r === 'all' ? '' : r })} />
                </div>
            </div>
            {!d && !error && <p className="ov-none">Loading…</p>}
            {d && (
                <div className="an">
                    <div className="an-col">
                        {days.length === 0 ? <p className="ov-none">No registrations or payments yet.</p>
                            : numbers ? <DayTable days={days} {...links} /> : <DayCharts days={days} range={range} {...links} />}
                    </div>
                    <div className="an-col">
                        <Circuits d={d} {...links} />
                        <Sources d={d} {...links} />
                    </div>
                    <Riders d={d} {...links} />
                    <Hours d={d} />
                </div>
            )}
        </>
    );
}
