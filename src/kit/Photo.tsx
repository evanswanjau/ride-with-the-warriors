import { highlightImgProps, type Highlight } from '../data/highlights';

/**
 * A photo in a fixed frame. The frame keeps its size and the slot colour shows if the
 * image is slow or fails, so a layout never collapses. Only `eager` photos load first.
 */
export function Photo({ photo, ratio, position = '50% 30%', radius = 'none', eager, sizes, className }: {
    photo: Highlight;
    ratio: string;
    position?: string;
    radius?: 'card' | 'photo' | 'none';
    eager?: boolean;
    sizes?: string;
    className?: string;
}) {
    const cls = ['k-photo', radius !== 'none' && `k-photo--${radius}`, className].filter(Boolean).join(' ');
    return (
        <div className={cls} style={{ aspectRatio: ratio, backgroundColor: 'var(--color-slot)' }}>
            <img
                {...highlightImgProps(photo, sizes)}
                style={{ objectPosition: position }}
                loading={eager ? undefined : 'lazy'}
                fetchPriority={eager ? 'high' : undefined}
                decoding="async"
            />
        </div>
    );
}
