/**
 * Register progress as a route with four pins (guide section 5; shape from reg27.mjs), or two for
 * the raffle: the first and last pin of the same road.
 * The travelled part is logo green, the current pin larger, its label bold. Labels are HTML so they
 * stay 13px however narrow the screen. A hidden list gives
 * screen readers the steps as well as the one-line label.
 */
const DEFAULT_LABELS = ['Circuit', 'Type', 'Riders', 'Review'] as const;
const PX = [22, 124, 226, 328];
const PY = [26, 14, 28, 16];
const DONE = [0, 134, 267, 400];
const ROAD = `M${PX[0]} ${PY[0]} C 60 ${PY[0]}, 90 ${PY[1]}, ${PX[1]} ${PY[1]} S 190 ${PY[2]}, ${PX[2]} ${PY[2]} S 290 ${PY[3]}, ${PX[3]} ${PY[3]}`;

export function RouteProgress({ step, labels = DEFAULT_LABELS, onStep }: {
    step: 1 | 2 | 3 | 4;
    labels?: readonly [string, string, string, string] | readonly [string, string];
    /** Makes the labels buttons that open their step. */
    onStep?: (step: number) => void;
}) {
    const current = step - 1;
    const pins = labels.length === 2 ? [0, 3] : [0, 1, 2, 3];
    return (
        <div className="k-progress">
            <svg viewBox="0 0 350 40" role="img" aria-label={`Step ${step} of ${labels.length}: ${labels[current]}`}>
                <path d={ROAD} fill="none" stroke="var(--color-ink)" strokeWidth="9" strokeLinecap="round" />
                <path d={ROAD} fill="none" stroke="var(--color-slot)" strokeWidth="4" strokeLinecap="round" />
                <path
                    className="k-fill" d={ROAD} fill="none" stroke="var(--color-road)" strokeWidth="4" strokeLinecap="round"
                    pathLength="400" strokeDasharray={`${DONE[pins[current]]} 400`}
                />
                {labels.map((label, i) => (
                    <circle
                        key={label} cx={PX[pins[i]]} cy={PY[pins[i]]} r={i === current ? 10 : 7}
                        fill={i <= current ? 'var(--color-road)' : 'var(--color-paper)'} stroke="var(--color-ink)" strokeWidth="3"
                    />
                ))}
            </svg>
            <div className="k-progress__labels" aria-hidden={onStep ? undefined : true}>
                {labels.map((label, i) => {
                    const cls = i === current ? 'k-progress__label k-progress__label--on' : 'k-progress__label';
                    return onStep
                        ? <button key={label} type="button" className={cls} aria-label={`Go to step ${i + 1}: ${label}`} onClick={() => onStep(i + 1)}>{label}</button>
                        : <span key={label} className={cls}>{label}</span>;
                })}
            </div>
            <ol className="k-sr-only">
                {labels.map((label, i) => <li key={label} aria-current={i === current ? 'step' : undefined}>{label}</li>)}
            </ol>
        </div>
    );
}
