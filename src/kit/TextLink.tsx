import { Link, type LinkProps } from 'react-router-dom';

/** A second action as a link: weight 600, ink, 3px yellow underline, 44px tall on phones. */
export function TextLink({ className, ...rest }: LinkProps) {
    return <Link {...rest} className={className ? `k-link ${className}` : 'k-link'} />;
}
