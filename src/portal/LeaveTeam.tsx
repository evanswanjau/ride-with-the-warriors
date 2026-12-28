import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ErrorNote, Sheet, TagButton } from '../kit';
import { entriesApi } from '../publicApi';
import { entryTitle } from './format';
import type { Entry } from './types';

/** "Leave team" for a member, "Give up this team" for whoever made it (leaveKind.ts), after asking. */
export function LeaveTeam({ entry, kind, onLeft }: { entry: Entry; kind: 'leave' | 'giveUp'; onLeft: () => void }) {
    const navigate = useNavigate();
    const [asking, setAsking] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const label = kind === 'leave' ? 'Leave team' : 'Give up this team';

    const leave = async () => {
        setBusy(true);
        setError('');
        try {
            await entriesApi.leave(entry.registrationGroupId!);
            // First to the list: this entry may be gone from the account once it has loaded again.
            navigate('/account/entries');
            onLeft();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not do that. Try again.');
            setBusy(false);
        }
    };

    return (
        <>
            <TagButton variant="outline" full onClick={() => { setError(''); setAsking(true); }}>{label}</TagButton>
            {asking && (
                <Sheet title={kind === 'leave' ? 'Leave this team?' : 'Give up this team?'} onClose={() => setAsking(false)}>
                    <div className="rp-stack">
                        <p>
                            {kind === 'leave'
                                ? <>You lose your place on {entryTitle(entry)}. To come back, you need a new invite from the captain.</>
                                : <>This cancels {entryTitle(entry)} for every rider on it, and their payment links stop working.</>}
                        </p>
                        <ErrorNote message={error} />
                        <TagButton full waiting={busy} onClick={() => void leave()}>{busy ? 'One moment…' : label}</TagButton>
                        <TagButton variant="outline" full disabled={busy} onClick={() => setAsking(false)}>{kind === 'leave' ? 'Stay on the team' : 'Keep the team'}</TagButton>
                    </div>
                </Sheet>
            )}
        </>
    );
}
