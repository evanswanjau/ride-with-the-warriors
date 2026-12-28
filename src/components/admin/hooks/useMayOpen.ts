import type { LinkProps } from 'react-router-dom';
import { mayOpen } from '../nav';
import { useAdminShell } from '../useAdminShell';

/** Says whether the person here may open an admin page. */
export function useMayOpen(): (to: LinkProps['to']) => boolean {
    const { admin } = useAdminShell();
    return to => typeof to !== 'string' || mayOpen(admin, to);
}
