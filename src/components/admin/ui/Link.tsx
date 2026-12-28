import { Link as RouterLink, type LinkProps } from 'react-router-dom';
import { useMayOpen } from '../hooks/useMayOpen';

/**
 * A link to another admin page. For someone who may not open that page it is plain text;
 * with `action` ("See all") it is not there at all, because the words alone say nothing.
 */
export default function Link({ action, ...props }: LinkProps & { action?: boolean }) {
    const mayOpen = useMayOpen();
    if (mayOpen(props.to)) return <RouterLink {...props} />;
    return action ? null : <span className={`${props.className ?? ''} is-plain`.trim()} title={props.title}>{props.children}</span>;
}
