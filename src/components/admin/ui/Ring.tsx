import { Cell, Pie, PieChart, Tooltip } from 'recharts';
import { tooltipStyle } from './chartRange';

export interface RingPart {
    label: string;
    count: number;
    fill: string;
}

/** Shares of one whole, with the whole in the middle. The names and numbers stand beside it on the page, so the ring itself is hidden from screen readers. */
export default function Ring({ parts, size, middle, under }: { parts: RingPart[]; size: number; middle: string; under?: string }) {
    const shown = parts.filter(p => p.count > 0);
    const all = Math.max(1, shown.reduce((n, p) => n + p.count, 0));
    return (
        <div className="ad-ring" style={{ width: size, height: size }} aria-hidden>
            <p><b>{middle}</b>{under && <span>{under}</span>}</p>
            <PieChart width={size} height={size} accessibilityLayer={false}>
                <Pie data={shown} dataKey="count" nameKey="label" innerRadius="70%" outerRadius="100%" startAngle={90} endAngle={-270} stroke="var(--ad-surface)" strokeWidth={shown.length > 1 ? 2 : 0} isAnimationActive={false}>
                    {shown.map(p => <Cell key={p.label} fill={p.fill} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: 'var(--ad-t1)' }} formatter={(v, name) => [`${Number(v).toLocaleString()} (${Math.round((Number(v) / all) * 100)}%)`, name]} />
            </PieChart>
        </div>
    );
}
