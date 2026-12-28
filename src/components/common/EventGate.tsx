import type { ReactNode } from 'react';
import { useCurrentEvent } from '../../hooks/useCurrentEvent';
import EventStatePage from '../../pages/EventStatePage';
import LoadFailedPage from '../../pages/LoadFailedPage';
import type { GatedFlow } from '../../pages/eventStateCopy';
import { gateView } from './gateView';

/**
 * Shows `children` (the form) only while the server says registration (or the raffle) is
 * open; otherwise the upcoming, closed or finished page. Organisers open and close them in
 * the admin, so no deploy is needed. If the server cannot be reached the page says so and
 * tries again; it never says registration is closed when it does not know.
 */
const EventGate = ({ what, children }: { what: GatedFlow; children: ReactNode }) => {
    const current = useCurrentEvent();
    const view = gateView(current, what);
    if (view === 'loading') return <div className="min-h-screen" role="status" aria-label="Loading" />;
    if (view === 'error') return <LoadFailedPage what={what} />;
    if (view === 'open') return <>{children}</>;
    return <EventStatePage what={what} state={view} event={current.event} />;
};

export default EventGate;
