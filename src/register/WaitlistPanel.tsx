import { TagButton } from '../kit';
import { entriesApi, type Draft } from '../publicApi';
import { Card, ErrorNote } from './ui';

/**
 * The event is full: the entry can wait in the queue instead (no payment taken). Organisers
 * contact people in order when places come free. `onChange` gets the draft back.
 */
export function WaitlistPanel({ draft, onChange, busy, error }: {
    draft: Draft; onChange: (call: () => Promise<{ draft: Draft }>) => void; busy: boolean; error?: string;
}) {
    const place = draft.waitlist;
    return (
        <Card label="Waitlist">
            <p className="r27-title">{place ? 'You are on the waitlist' : 'The ride is full'}</p>
            {place ? (
                <p className="r27-text">You are number <strong>{place.position}</strong> in the queue for {place.riders} place{place.riders === 1 ? '' : 's'}. We will contact you if places come free. Nothing has been paid.</p>
            ) : (
                <p className="r27-text">All places are taken. Join the waitlist and we will contact you, in order, if places come free. You pay nothing now.</p>
            )}
            <ErrorNote message={error ?? ''} />
            <div className="r27-actions">
                {place
                    ? <TagButton variant="outline" disabled={busy} onClick={() => onChange(entriesApi.leaveWaitlist)}>Leave the waitlist</TagButton>
                    : <TagButton disabled={busy} onClick={() => onChange(entriesApi.joinWaitlist)}>Join the waitlist</TagButton>}
            </div>
        </Card>
    );
}
