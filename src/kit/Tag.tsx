/**
 * The dog-tag button (guide section 5): a rounded tag with a punched hole and a flat edge
 * underneath. One main tag per screen; second actions use variant="outline" or a TextLink.
 */
import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

export type TagVariant = 'main' | 'gold' | 'outline';

interface TagLook { variant?: TagVariant; small?: boolean; full?: boolean }

const VARIANT: Record<TagVariant, string> = { main: '', gold: 'k-tag--gold', outline: 'k-tag--line' };

function tagClass({ variant = 'main', small, full }: TagLook, waiting: boolean, extra?: string) {
    return ['k-tag', VARIANT[variant], small && 'k-tag--sm', full && 'k-tag--full', waiting && 'k-tag--wait', extra]
        .filter(Boolean)
        .join(' ');
}

export function TagButton({ variant, small, full, waiting = false, className, type = 'button', disabled, children, ...rest }:
    ButtonHTMLAttributes<HTMLButtonElement> & TagLook & { waiting?: boolean }) {
    return (
        <button
            {...rest}
            type={type}
            className={tagClass({ variant, small, full }, waiting, className)}
            disabled={disabled || waiting}
            aria-busy={waiting || undefined}
        >
            {children}
        </button>
    );
}

export function TagLink({ variant, small, full, className, ...rest }: LinkProps & TagLook) {
    return <Link {...rest} className={tagClass({ variant, small, full }, false, className)} />;
}
