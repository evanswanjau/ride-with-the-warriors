import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCurrentEvent } from '../../hooks/useCurrentEvent';
import { entriesApi } from '../../publicApi';
import { useDraft } from '../DraftContext';
import { EMPTY_RIDER } from '../fields';
import type { CopyNote } from '../RegisterFlow';
import StepFrame from '../StepFrame';
import { ErrorNote, LinkButton, MissingList, StepFooter } from '../ui';
import FamilyRiders from './FamilyRiders';
import { focusForm, PendingForms, saveOpenForms, type PendingForm } from './pendingForms';
import { AddRider, RiderCard } from './RiderCard';
import { SavedRiders } from './SavedRiders';
import TeamRiders from './TeamRiders';
import { useAddMyself } from './useAddMyself';
import { useSavedRiders } from './useSavedRiders';

/**
 * One rider, most often the account holder: their saved details go on by themselves. Someone who
 * never rode gets the form with their account's details in it.
 */
function IndividualRiders() {
    const { draft, save, busy } = useDraft();
    const { account } = useAuth();
    const saved = useSavedRiders();
    const adding = useAddMyself(saved);
    const [someoneElse, setSomeoneElse] = useState(false);
    const rider = draft?.riders[0];
    const first = saved?.length === 0 && !someoneElse;

    const changeRider = async () => {
        if (rider && await save(() => entriesApi.removeRider(rider.id))) setSomeoneElse(true);
    };

    return (
        <div className="r27-stack">
            <SavedRiders riders={saved} single />
            {rider ? (
                <>
                    <RiderCard key={rider.id} rider={rider} canRemove={false} />
                    <div><LinkButton disabled={busy} onClick={() => void changeRider()}>Register someone new instead</LinkButton></div>
                </>
            ) : saved && !adding && (
                <AddRider
                    key={someoneElse ? 'new' : 'me'}
                    label={first ? 'Your details' : 'Add the rider'}
                    startOpen={first || someoneElse}
                    initial={first && account ? { ...EMPTY_RIDER, firstName: account.firstName, lastName: account.lastName, email: account.email ?? '', phoneNumber: account.phone ?? '' } : undefined}
                />
            )}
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
    const { draft, base, error, busy } = useDraft();
    const navigate = useNavigate();
    const copied = (useLocation().state as { copied?: CopyNote } | null)?.copied;
    const [forms] = useState(() => new Set<PendingForm>());
    const [unsaved, setUnsaved] = useState({ message: '', tries: 0 });
    const [reviewing, setReviewing] = useState(false);
    // Focused once the note above has shown, so the note's own scroll does not move the page away from it.
    const stuck = useRef<HTMLElement | null>(null);
    useEffect(() => {
        if (unsaved.message) focusForm(stuck.current);
    }, [unsaved]);
    if (!draft) return null;
    const circuit = event?.circuits.find(c => c.id === draft.circuitId);
    const typeCount = circuit?.entryTypes.length ?? 1;
    const general = draft.missing.filter(m => !m.riderId && m.code !== 'INVITE_PENDING');

    /** Saves any form left open with details in it, then goes to Review; stops at one it cannot save. */
    const review = async () => {
        setReviewing(true);
        const result = await saveOpenForms(forms);
        setReviewing(false);
        if (result.ok) { navigate(`${base}/review`); return; }
        stuck.current = result.element;
        setUnsaved(u => ({ message: 'Finish or clear the open form, then press Review.', tries: u.tries + 1 }));
    };

    return (
        <StepFrame
            step={3}
            title={draft.type === 'team' ? 'Your Team' : draft.type === 'family' ? 'Your Family' : 'Rider Details'}
            lead={`${circuit?.title ?? draft.circuitId.toUpperCase()} · ${draft.type === 'individual' ? 'Individual' : draft.type === 'team' ? 'Team' : 'Family'} entry. Saved as you go.`}
            footer={(
                <StepFooter
                    summary={draft.riders.length ? `${draft.riders.length} rider${draft.riders.length === 1 ? '' : 's'} on the entry` : 'No riders yet'}
                    onBack={() => navigate(typeCount > 1 ? `${base}/type?circuit=${draft.circuitId}` : `${base}/circuit`)} next={() => void review()} nextLabel="Review" busy={reviewing || busy}
                />
            )}
        >
            {copied && <p className="r27-text" role="status">{copiedText(copied)}</p>}
            <ErrorNote message={error} />
            <ErrorNote message={unsaved.message} />
            <MissingList missing={general} />
            <PendingForms value={forms}>
                {draft.type === 'team' ? <TeamRiders /> : draft.type === 'family' ? <FamilyRiders /> : <IndividualRiders />}
            </PendingForms>
        </StepFrame>
    );
};

export default RidersStep;
