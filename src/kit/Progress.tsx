/**
 * Register progress as a route with four pins (guide section 5; shape from reg27.mjs).
 * The travelled part is yellow, the current pin larger, its label bold. A hidden list gives
 * screen readers the steps as well as the one-line label.
 */
const DEFAULT_LABELS = ['Circuit', 'Type', 'Riders', 'Review'] as const;
const PX = [22, 124, 226, 328];
const PY = [26, 14, 28, 16];
const DONE = [0, 134, 267, 400];
const ROAD = `M${PX[0]} ${PY[0]} C 60 ${PY[0]}, 90 ${PY[1]}, ${PX[1]} ${PY[1]} S 190 ${PY[2]}, ${PX[2]} ${PY[2]} S 290 ${PY[3]}, ${PX[3]} ${PY[3]}`;

export function RouteProgress({ step, labels = DEFAULT_LABELS }: {
    step: 1 | 2 | 3 | 4;
    labels?: readonly [string, string, string, string];
}) {
    const current = step - 1;
    return (
        <div className="k-progress">
            <svg viewBox="0 0 350 62" role="img" aria-label={`Step ${step} of 4: ${labels[current]}`}>
                <path d={ROAD} fill="none" stroke="var(--color-ink)" strokeWidth="9" strokeLinecap="round" />
                <path d={ROAD} fill="none" stroke="var(--color-slot)" strokeWidth="4" strokeLinecap="round" />
                <path
                    className="k-fill" d={ROAD} fill="none" stroke="var(--color-road)" strokeWidth="4" strokeLinecap="round"
                    pathLength="400" strokeDasharray={`${DONE[current]} 400`}
                />
                {labels.map((label, i) => (
                    <circle
                        key={label} cx={PX[i]} cy={PY[i]} r={i === current ? 10 : 7}
                        fill={i <= current ? 'var(--color-road)' : 'var(--color-paper)'} stroke="var(--color-ink)" strokeWidth="3"
                    />
                ))}
                {labels.map((label, i) => (
                    <text
                        key={label} x={PX[i]} y="56" dx={i === 0 ? -10 : i === 3 ? 10 : 0}
                        textAnchor={i === 0 ? 'start' : i === 3 ? 'end' : 'middle'}
                        fontFamily="var(--font-mono)" fontSize="13" fontWeight={i === current ? 600 : 400}
                        fill={i === current ? 'var(--color-ink)' : 'var(--color-muted)'}
                    >
                        {label}
                    </text>
                ))}
            </svg>
            <ol className="k-sr-only">
                {labels.map((label, i) => <li key={label} aria-current={i === current ? 'step' : undefined}>{label}</li>)}
            </ol>
        </div>
    );
}
