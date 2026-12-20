import type { CSSProperties, ReactNode } from 'react';

/**
 * Paper card with a 2px ink border (guide section 5). On a dark section it gets a paper
 * border and an 8px yellow edge by itself; `edge` adds that edge on paper too.
 * `hole` is for the large bib only: the hole belongs to buttons and the bib, never cards in general.
 */
export function Card({ as: Tag = 'div', edge, hole, photo, className, style, children }: {
    as?: 'div' | 'article' | 'section';
    edge?: boolean;
    hole?: boolean;
    photo?: ReactNode;
    className?: string;
    style?: CSSProperties;
    children?: ReactNode;
}) {
    const cls = ['k-card', edge && 'k-card--edge', hole && 'k-card--hole', photo && 'k-card--photo', className]
        .filter(Boolean)
        .join(' ');
    if (!photo) return <Tag className={cls} style={style}>{children}</Tag>;
    return (
        <Tag className={cls} style={style}>
            <div className="k-card__photo">{photo}</div>
            <div className="k-card__body">{children}</div>
        </Tag>
    );
}
