import { useLocation, useNavigate } from 'react-router-dom';
import { useCurrentEvent } from '../../hooks/useCurrentEvent';
import { useDraft } from '../DraftContext';
import type { CopyNote } from '../RegisterFlow';
import StepFrame from '../StepFrame';
import { ErrorNote, MissingList, StepFooter } from '../ui';
import FamilyRiders from './FamilyRiders';
import { AddRider, RiderCard } from './RiderCard';
import { SavedRiders } from './SavedRiders';
import TeamRiders from './TeamRiders';

function IndividualRiders() {
    const { draft } = useDraft();
    const rider = draft?.riders[0];
    return (
        <div className="r27-stack">
            <SavedRiders single />
            {rider ? <RiderCard key={rider.id} rider={rider} /> : <AddRider label="Add the rider" />}
        </div>
    );
}

function copiedText(note: CopyNote): string {
    const parts = ['We brought back the riders from your last entry. Check their details below.'];
    if (note.invited) parts.push(`${note.invited} team member${note.invited === 1 ? ' is' : 's are'} ready to invite: press Send.`);
    for (const s of note.skipped) parts.push(`${s.firstName} ${s.lastName} ${s.reason === 'ALREADY_ENTERED' ? 'is already entered this year' : 'has no phone or email to invite'}.`);
    return parts.join(' ');
}

/** Step 3: who is riding. Each change is saved as it is made. */
const RidersStep = () => {
    const { event } = useCurrentEvent();
    const { draft, base, error } = useDraft();
    const navigate = useNavigate();
    const copied = (useLocation().state as { copied?: CopyNote } | null)?.copied;
    if (!draft) return null;
    const circuit = event?.circuits.find(c => c.id === draft.circuitId);
    const typeCount = circuit?.entryTypes.length ?? 1;
    const general = draft.missing.filter(m => !m.riderId && m.code !== 'INVITE_PENDING');

    return (
        <StepFrame
            step={3}
            title={draft.type === 'team' ? 'Your Team' : draft.type === 'family' ? 'Your Family' : 'Rider Details'}
            lead={`${circuit?.title ?? draft.circuitId.toUpperCase()} · ${draft.type === 'individual' ? 'Individual' : draft.type === 'team' ? 'Team' : 'Family'} entry. Saved as you go.`}
            footer={(
                <StepFooter
                    summary={draft.riders.length ? `${draft.riders.length} rider${draft.riders.length === 1 ? '' : 's'} on the entry` : 'No riders yet'}
                    onBack={() => navigate(typeCount > 1 ? `${base}/type?circuit=${draft.circuitId}` : `${base}/circuit`)} next={() => navigate(`${base}/review`)} nextLabel="Review"
                />
            )}
        >
            {copied && <p className="r27-text" role="status">{copiedText(copied)}</p>}
            <ErrorNote message={error} />
            <MissingList missing={general} />
            {draft.type === 'team' ? <TeamRiders /> : draft.type === 'family' ? <FamilyRiders /> : <IndividualRiders />}
        </StepFrame>
    );
};

export default RidersStep;
