import { Children, isValidElement, type ReactNode } from 'react';

/** A page band: paper by default, forest ink when dark. Pages alternate the two. */
export function Section({ tone = 'paper', id, className, label, children }: {
    tone?: 'paper' | 'dark';
    id?: string;
    className?: string;
    label?: string;
    children: ReactNode;
}) {
    const cls = ['k-sec', tone === 'dark' && 'k-dark', className].filter(Boolean).join(' ');
    return <section className={cls} id={id} aria-label={label}>{children}</section>;
}

/** The small mono label above a headline. */
export function Eyebrow({ children }: { children: ReactNode }) {
    return <p className="k-eye">{children}</p>;
}

/** The one green word in a headline. */
export function Em({ children }: { children: ReactNode }) {
    return <span className="k-em">{children}</span>;
}

const SIZE = { hero: 'k-h-hero', section: 'k-h-sec', card: 'k-h-card' } as const;

/** Wide, heavy, upper-case headline. At most one <Em> (guide type rule 1). */
export function Headline({ as: Tag = 'h2', size, children }: {
    as?: 'h1' | 'h2' | 'h3';
    size: keyof typeof SIZE;
    children: ReactNode;
}) {
    if (import.meta.env.DEV) {
        const greens = Children.toArray(children).filter((c) => isValidElement(c) && c.type === Em).length;
        if (greens > 1) throw new Error('One green word per headline');
    }
    return <Tag className={SIZE[size]}>{children}</Tag>;
}
