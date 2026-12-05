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
            <p className="rg-card-title">{place ? 'You are on the waitlist' : 'The ride is full'}</p>
            {place ? (
                <p className="rg-text">You are number <span className="rg-strong">{place.position}</span> in the queue for {place.riders} place{place.riders === 1 ? '' : 's'}. We will contact you if places come free. Nothing has been paid.</p>
            ) : (
                <p className="rg-text">All places for this ride are taken. Join the waitlist and we will contact you, in order, if places come free. No payment is taken now.</p>
            )}
            <ErrorNote message={error ?? ''} />
            <div className="rg-actions">
                {place
                    ? <button type="button" className="rd4-back-btn" disabled={busy} onClick={() => onChange(entriesApi.leaveWaitlist)}>Leave the waitlist</button>
                    : <button type="button" className="rd4-cta-btn" disabled={busy} onClick={() => onChange(entriesApi.joinWaitlist)}><span className="rd4-cta-shimmer" /><span>Join the waitlist</span></button>}
            </div>
        </Card>
    );
}
