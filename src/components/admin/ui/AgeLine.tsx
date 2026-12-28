import { Link } from 'react-router-dom';
import { CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { axisTick } from './chartRange';
import type { ColumnRow } from './Columns';

/** The riders by age as a curve, youngest first, with the count at each point. An age opens its riders. */
export default function AgeLine({ rows, state }: { rows: ColumnRow[]; state: unknown }) {
    const tick = ({ x, y, payload }: { x: number | string; y: number | string; payload: { value: string } }) => {
        const row = rows.find(r => r.label === payload.value);
        const text = <text x={x} y={Number(y) + 12} textAnchor="middle" {...axisTick}>{payload.value}</text>;
        return row?.count ? <Link className="an-tick" to={row.to} state={state} aria-label={`${row.label}: ${row.count}, see the riders`}>{text}</Link> : text;
    };
    return (
        <ResponsiveContainer width="100%" height={190}>
            <LineChart data={rows} margin={{ top: 26, right: 26, left: 26, bottom: 0 }} accessibilityLayer={false}>
                <CartesianGrid vertical={false} stroke="var(--ad-border)" />
                <XAxis dataKey="label" tick={tick} axisLine={{ stroke: 'var(--ad-border2)' }} tickLine={false} interval={0} height={26} />
                <YAxis hide domain={[0, 'dataMax']} tickCount={4} />
                <Line isAnimationActive={false} type="linear" dataKey="count" stroke="var(--ad-slate)" strokeWidth={2} dot={{ r: 4, fill: 'var(--ad-slate)', stroke: 'var(--ad-surface)', strokeWidth: 2 }} activeDot={false}>
                    <LabelList dataKey="count" position="top" offset={10} style={{ fill: 'var(--ad-t1)', fontSize: 13, fontWeight: 600, stroke: 'var(--ad-surface)', strokeWidth: 5, paintOrder: 'stroke' }} />
                </Line>
            </LineChart>
        </ResponsiveContainer>
    );
}
