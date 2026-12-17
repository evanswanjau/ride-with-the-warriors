import type { Highlight } from '../data/highlights';
import { useInView } from './motion';

/**
 * A row of photos sliding slowly sideways (75s loop). The row is written twice for a
 * seamless loop; the copy is hidden from screen readers. Pauses when off screen.
 */
export function PhotoStrip({ photos, tile }: { photos: Highlight[]; tile: { w: number; h: number } }) {
    const [ref, inView] = useInView<HTMLElement>();
    const row = (hidden: boolean) => (
        <div className="k-strip__row" aria-hidden={hidden || undefined}>
            {photos.map((p, i) => (
                <img
                    key={i} src={p.src} srcSet={p.srcSet} sizes={`${tile.w}px`} alt={hidden ? '' : p.alt}
                    width={tile.w} height={tile.h} loading="lazy" decoding="async" data-year={p.year}
                />
            ))}
        </div>
    );
    return (
        <section ref={ref} className="k-strip" aria-label="Photos from the ride" data-offscreen={inView ? undefined : ''}>
            <div className="k-strip__track">
                {row(false)}
                {row(true)}
            </div>
        </section>
    );
}
