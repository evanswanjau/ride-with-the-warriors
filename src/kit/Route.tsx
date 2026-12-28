/**
 * The route line (guide section 5): ink underneath, the lighter logo green on top, one path, round ends.
 * Drawn in SVG user units so it scales with its viewBox. The rider dot moves with SVG
 * <animateMotion>, which CSS cannot stop, so under reduce-motion the dot sits still,
 * 8% along the route (placed with offset-path, which inside an SVG uses its user units).
 * Map tags and any SVG text must be drawn at a scale that keeps them at 13px or more.
 */
import type { ReactNode } from 'react';
import { useReducedMotion } from './motion';

export function RouteLine({ d, viewBox, inkWidth = 13, roadWidth = 7, draw, dot, children, className }: {
    d: string;
    viewBox: string;
    inkWidth?: number;
    roadWidth?: number;
    draw?: boolean;
    dot?: { dur: string };
    children?: ReactNode;
    className?: string;
}) {
    const reduced = useReducedMotion();
    return (
        <svg viewBox={viewBox} className={className} aria-hidden="true" focusable="false">
            <path d={d} fill="none" stroke="var(--color-ink)" strokeWidth={inkWidth} strokeLinecap="round" />
            <path
                d={d} fill="none" stroke="var(--color-logo-light)" strokeWidth={roadWidth} strokeLinecap="round"
                className={draw ? 'k-route-draw' : undefined} pathLength={draw ? 1000 : undefined}
            />
            {children}
            {dot && (
                <circle
                    className="k-route-dot" r="9" fill="var(--color-ink)" stroke="var(--color-logo-light)" strokeWidth="4"
                    style={reduced ? { offsetPath: `path('${d}')`, offsetDistance: '8%' } : undefined}
                >
                    {!reduced && (
                        <animateMotion dur={dot.dur} repeatCount="indefinite" path={d} keyPoints="1;0" keyTimes="0;1" calcMode="linear" />
                    )}
                </circle>
            )}
        </svg>
    );
}

/** A light green pin with an ink ring; the finish pin is finish green. Pops in once. */
export function Pin({ x, y, r = 12, finish }: { x: number; y: number; r?: number; finish?: boolean }) {
    return (
        <circle
            className="k-pin" cx={x} cy={y} r={r}
            fill={finish ? 'var(--color-finish)' : 'var(--color-logo-light)'} stroke="var(--color-ink)" strokeWidth="4"
        />
    );
}

/** The label beside a pin: paper box, 2px ink border, mono text on one or two lines. */
export function MapTag({ x, y, top, bottom }: { x: number; y: number; top: string; bottom?: string }) {
    const width = Math.max(top.length, bottom?.length ?? 0) * 10.4 + 24;
    const height = bottom ? 56 : 32;
    return (
        <g>
            <rect x={x + 20} y={y - height / 2} width={width} height={height} rx="10" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="2" />
            <text x={x + 32} y={bottom ? y - 6 : y + 6} fontFamily="var(--font-mono)" fontSize="17" fontWeight="600" fill="var(--color-ink)">{top}</text>
            {bottom && <text x={x + 32} y={y + 19} fontFamily="var(--font-mono)" fontSize="17" fill="var(--color-muted)">{bottom}</text>}
        </g>
    );
}

/** The small route on a circuit card: 220 x 56, a start pin, named for screen readers. */
export function MiniRoute({ d, label, width = 220, height = 56 }: { d: string; label: string; width?: number; height?: number }) {
    return (
        <svg viewBox="0 0 220 56" width={width} height={height} role="img" aria-label={label} className="k-mini">
            <path d={d} fill="none" stroke="var(--color-ink)" strokeWidth="9" strokeLinecap="round" />
            <path d={d} fill="none" stroke="var(--color-logo-light)" strokeWidth="4" strokeLinecap="round" />
            <circle cx="10" cy="44" r="7" fill="var(--color-logo-light)" stroke="var(--color-ink)" strokeWidth="3" />
        </svg>
    );
}
