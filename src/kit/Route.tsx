/**
 * The route line (guide section 5): ink underneath, yellow on top, one path, round ends.
 * Drawn in SVG user units so it scales with its viewBox. The rider dot moves with SVG
 * <animateMotion> (CSS offset-path is in pixels and does not scale); under reduce-motion
 * the caller passes `reduced` and the dot sits still, 8% along the route.
 */
import type { ReactNode } from 'react';

export function RouteLine({ d, viewBox, inkWidth = 13, roadWidth = 7, draw, dot, reduced, children, className }: {
    d: string;
    viewBox: string;
    inkWidth?: number;
    roadWidth?: number;
    draw?: boolean;
    dot?: { dur: string };
    reduced?: boolean;
    children?: ReactNode;
    className?: string;
}) {
    return (
        <svg viewBox={viewBox} className={className} aria-hidden="true" focusable="false">
            <path d={d} fill="none" stroke="var(--color-ink)" strokeWidth={inkWidth} strokeLinecap="round" />
            <path
                d={d} fill="none" stroke="var(--color-road)" strokeWidth={roadWidth} strokeLinecap="round"
                className={draw ? 'k-route-draw' : undefined} pathLength={draw ? 1000 : undefined}
            />
            {children}
            {dot && (
                <circle
                    className="k-route-dot" r="9" fill="var(--color-ink)" stroke="var(--color-road)" strokeWidth="4"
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

/** A yellow pin with an ink ring; the finish pin is finish green. Pops in once. */
export function Pin({ x, y, r = 12, finish }: { x: number; y: number; r?: number; finish?: boolean }) {
    return (
        <circle
            className="k-pin" cx={x} cy={y} r={r}
            fill={finish ? 'var(--color-finish)' : 'var(--color-road)'} stroke="var(--color-ink)" strokeWidth="4"
        />
    );
}

/** The label beside a pin: paper box, 2px ink border, mono text on one or two lines. */
export function MapTag({ x, y, top, bottom }: { x: number; y: number; top: string; bottom?: string }) {
    const width = Math.max(top.length, bottom?.length ?? 0) * 8.8 + 22;
    const height = bottom ? 46 : 28;
    return (
        <g>
            <rect x={x + 20} y={y - height / 2} width={width} height={height} rx="10" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="2" />
            <text x={x + 31} y={bottom ? y - 4 : y + 5} fontFamily="var(--font-mono)" fontSize="14" fontWeight="600" fill="var(--color-ink)">{top}</text>
            {bottom && <text x={x + 31} y={y + 14} fontFamily="var(--font-mono)" fontSize="13" fill="var(--color-muted)">{bottom}</text>}
        </g>
    );
}

/** The small route on a circuit card: 220 x 56, a start pin, named for screen readers. */
export function MiniRoute({ d, label, width = 220, height = 56 }: { d: string; label: string; width?: number; height?: number }) {
    return (
        <svg viewBox="0 0 220 56" width={width} height={height} role="img" aria-label={label} className="k-mini">
            <path d={d} fill="none" stroke="var(--color-ink)" strokeWidth="9" strokeLinecap="round" />
            <path d={d} fill="none" stroke="var(--color-road)" strokeWidth="4" strokeLinecap="round" />
            <circle cx="10" cy="44" r="7" fill="var(--color-road)" stroke="var(--color-ink)" strokeWidth="3" />
        </svg>
    );
}
