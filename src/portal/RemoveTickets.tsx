import { useState } from 'react';
import { ErrorNote, Sheet, TagButton } from '../kit';
import { publicApi } from '../publicApi';

/** Removes every unpaid raffle ticket of the current event, after asking. `onRemoved` gets how many went. */
export function RemoveTickets({ count, onRemoved }: { count: number; onRemoved: (removed: number) => void }) {
    const [asking, setAsking] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const tickets = `${count} unpaid ${count === 1 ? 'ticket' : 'tickets'}`;

    const remove = async () => {
        setBusy(true);
        setError('');
        try {
            const { removed } = await publicApi.raffle.removeUnpaid();
            setAsking(false);
            onRemoved(removed);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not remove the tickets. Try again.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <TagButton variant="outline" full onClick={() => { setError(''); setAsking(true); }}>Remove {tickets}</TagButton>
            {asking && (
                <Sheet title="Remove tickets?" onClose={() => setAsking(false)}>
                    <div className="rp-stack">
                        <p>This removes your {tickets}. Paid tickets stay. You can buy again at any time while the raffle is open.</p>
                        <ErrorNote message={error} />
                        <TagButton full waiting={busy} onClick={() => void remove()}>{busy ? 'Removing…' : `Remove ${count === 1 ? 'ticket' : 'tickets'}`}</TagButton>
                        <TagButton variant="outline" full disabled={busy} onClick={() => setAsking(false)}>Keep {count === 1 ? 'it' : 'them'}</TagButton>
                    </div>
                </Sheet>
            )}
        </>
    );
}
