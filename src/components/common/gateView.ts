import type { CurrentEvent } from '../../hooks/useCurrentEvent';
import type { GatedFlow } from '../../pages/eventStateCopy';
import type { LifecycleState } from '../../publicApi';

export type GateView = 'loading' | 'error' | LifecycleState;

/** What the gate shows: the form only when open; "could not load" when the server never answered. */
export function gateView(current: CurrentEvent, what: GatedFlow): GateView {
    if (current.status === 'loading') return 'loading';
    if (current.status === 'error') return 'error';
    return what === 'registration' ? current.registration : current.raffle;
}
