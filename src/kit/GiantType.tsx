import { useInView } from './motion';

/**
 * One line of outlined giant type, scrolling slowly sideways in its own band (guide section 5).
 * The text is written twice so the loop has no seam. Pauses when off screen.
 */
export function GiantType({ text, seconds = 60, className }: { text: string; seconds?: number; className?: string }) {
    const [ref, inView] = useInView<HTMLDivElement>();
    return (
        <div
            ref={ref}
            className={className ? `k-tape ${className}` : 'k-tape'}
            aria-hidden="true"
            data-offscreen={inView ? undefined : ''}
            style={{ animationDuration: `${seconds}s` }}
        >
            <span>{text}</span>
            <span>{text}</span>
        </div>
    );
}
