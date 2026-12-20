/**
 * Circuit names for the admin filters and details, from the server's current event (the same
 * ids every year). Falls back to the id while the event loads.
 */
import { getCurrentEvent, useCurrentEvent } from '../../hooks/useCurrentEvent';

export function circuitTitle(id: string): string {
    return getCurrentEvent().event?.circuits.find(c => c.id === id)?.title ?? id.toUpperCase();
}

/** [id, title] pairs for a circuit filter. */
export function useCircuitOptions(): (readonly [string, string])[] {
    const { event } = useCurrentEvent();
    return [...(event?.circuits ?? [])].sort((a, b) => a.sortOrder - b.sortOrder).map(c => [c.id, c.title] as const);
}
