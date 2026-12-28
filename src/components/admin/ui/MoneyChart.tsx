import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DayStats } from '../../../adminTypes';
import { axisTick, dayLabel, finishedDays, thousands, tooltipStyle } from './chartRange';
import { kes } from './format';

/** Money received per day, as a line. */
export default function MoneyChart({ days, height }: { days: DayStats[]; height: `${number}%` }) {
    return (
        <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={finishedDays(days)} margin={{ top: 8, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--ad-border)" />
                <XAxis dataKey="day" tick={axisTick} tickFormatter={dayLabel} axisLine={{ stroke: 'var(--ad-border2)' }} tickLine={false} interval="preserveStartEnd" minTickGap={40} height={24} />
                <YAxis width={38} tick={axisTick} axisLine={false} tickLine={false} allowDecimals={false} tickCount={4} tickFormatter={thousands} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: 'var(--ad-border2)' }} itemStyle={{ color: 'var(--ad-t1)' }} labelFormatter={dayLabel} formatter={v => [kes(Number(v)), 'Received']} />
                <Area isAnimationActive={false} type="linear" dataKey="revenue" stroke="var(--ad-mark)" strokeWidth={2} strokeLinejoin="round" fill="var(--ad-mark)" fillOpacity={0.1} dot={days.length <= 7 ? { r: 4, fill: 'var(--ad-mark)', fillOpacity: 1, stroke: 'var(--ad-surface)', strokeWidth: 2 } : false} activeDot={{ r: 5, stroke: 'var(--ad-surface)', strokeWidth: 2 }} />
            </AreaChart>
        </ResponsiveContainer>
    );
}
