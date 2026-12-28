import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { LinkProps } from 'react-router-dom';
import Link from './Link';

type Kind = 'main' | 'plain' | 'danger' | 'danger-line' | 'quiet';

/** Green `main` for the main action, `plain` for the others, `danger` only to cancel or delete, `quiet` for Close. */
export function Button({ kind = 'plain', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: Kind }) {
    return <button type="button" {...props} className={`ui-btn ui-btn-${kind}`} />;
}

/** A link to another page that looks like a button; not there for someone who may not open the page. */
export function ButtonLink({ kind = 'plain', ...props }: LinkProps & { kind?: Kind }) {
    return <Link action {...props} className={`ui-btn ui-btn-${kind}`} />;
}

interface IconProps {
    /** Read aloud; name the row too ("Edit Jane Doe"). */
    label: string;
    /** Shown on hover ("Edit"). */
    tip: string;
    danger?: boolean;
    children: ReactNode;
}

/** An icon in a table row. */
export function IconButton({ label, tip, danger, children, onClick }: IconProps & { onClick: () => void }) {
    return <button type="button" className={`ui-icon${danger ? ' is-danger' : ''}`} aria-label={label} data-tip={tip} onClick={onClick}>{children}</button>;
}

export function IconLink({ label, tip, children, ...link }: Omit<IconProps, 'danger'> & LinkProps) {
    return <Link action {...link} className="ui-icon" aria-label={label} data-tip={tip}>{children}</Link>;
}
