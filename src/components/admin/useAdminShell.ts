import { useOutletContext } from 'react-router-dom';
import type { AdminEvent } from '../../adminTypes';
import type { AdminUser } from '../../types';

/** What every admin page gets from the layout. */
export interface AdminShell {
    admin: AdminUser | null;
    /** Dark theme on (charts pick their tooltip colours from it). */
    dark: boolean;
    /** Event year chosen in the header (?year=); undefined means every year. */
    year: number | undefined;
    /** The chosen event; undefined until known. */
    event: AdminEvent | undefined;
    /** Call after changing an event or starting a year, so the year list and the Overview follow. */
    reloadEvents: () => void;
    /**
     * Says what was done, at the foot of the screen. The layout keeps the message, so it stays when the
     * page is made anew: starting a year or changing your own access does that (the Outlet's key).
     */
    notify: (message: string) => void;
}

export const useAdminShell = () => useOutletContext<AdminShell>();
