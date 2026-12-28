import type { OpenDraft } from './EntryCard';
import { isPastYear } from './event';
import { entryStatus, isPaid, liveRiders } from './format';
import type { Entry } from './types';

/**
 * What the account may do with an unpaid team (the server's leaveEntry decides in the end): a
 * member leaves it; whoever made a team paying rider by rider gives it up while nobody has paid.
 * Their own open draft is changed in the registration steps instead.
 */
export function leaveKind(e: Entry, draft?: OpenDraft | null): 'leave' | 'giveUp' | null {
    if (e.type !== 'team' || !e.registrationGroupId || isPastYear(e.eventYear) || entryStatus(e) !== 'UNPAID') return null;
    if (e.role === 'participant') return 'leave';
    if (!e.splitStartedAt || draft?.id === e.registrationGroupId || liveRiders(e).some(r => isPaid(r.status))) return null;
    return 'giveUp';
}
