/** Map contour lines behind a paper section, drifting slowly. Hidden on phones (cost). Shapes from home27.mjs. */
export function Contours({ lines, step, width = 1500 }: { lines: number; step: number; width?: number }) {
    const height = 60 + lines * step;
    return (
        <svg className="k-lines" viewBox={`-200 0 ${width + 200} ${height}`} width={width + 200} height={height} aria-hidden="true" focusable="false">
            {Array.from({ length: lines }, (_, i) => {
                const y = 60 + i * step;
                const d = `M-200 ${y} C 0 ${y - 60 + i * 5}, 180 ${y + 55 - i * 4}, 380 ${y - 8} S 720 ${y - 70 + i * 8}, 920 ${y + 8} S 1240 ${y + 40}, ${width} ${y - 20}`;
                return <path key={i} d={d} fill="none" stroke="var(--color-sage)" strokeWidth="1.2" />;
            })}
        </svg>
    );
}
