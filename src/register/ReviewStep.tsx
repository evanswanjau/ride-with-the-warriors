import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import RegistrationStepLayout from '../components/registration/ui/RegistrationStepLayout';
import { useCurrentEvent } from '../hooks/useCurrentEvent';
import { entriesApi } from '../publicApi';
import { useDraft } from './DraftContext';
import { fullName, headerOf, isAwaitingApproval, kes } from './fields';
import { CategoryChip } from './riders/RiderCard';
import { Card, ErrorNote, MissingList, StepFooter } from './ui';
import { WaitlistPanel } from './WaitlistPanel';

/** Step 4: what is being paid for, what is still missing, then pay (or wait, when the ride is full). */
const ReviewStep = () => {
    const { event } = useCurrentEvent();
    const { draft, base, save, busy, error, errorCode } = useDraft();
    const navigate = useNavigate();
    const [awaiting, setAwaiting] = useState(false);
    if (awaiting) {
        return (
            <RegistrationStepLayout title="Waiting for Approval" subtitle="Your military entry is saved.">
                <Card label="Waiting for approval">
                    <p className="rg-text">The organisers check every military entry. Once they approve it, the entry is confirmed at no cost and your bib number shows in your account. We will let you know by SMS and email.</p>
                    <Link to="/account" className="rd4-cta-btn" style={{ alignSelf: 'flex-start' }}>My account</Link>
                </Card>
            </RegistrationStepLayout>
        );
    }
    if (!draft) return null;

    const circuit = event?.circuits.find(c => c.id === draft.circuitId);
    const total = draft.pricing?.totalAmount ?? 0;
    const left = event?.ridersLeft ?? null;
    const full = !!draft.waitlist || errorCode === 'RIDER_CAP_REACHED' || (left !== null && left < Math.max(draft.riders.length, 1));
    const canHire = !!event?.bikeHirePrice && (event.bikesLeft === null || event.bikesLeft > 0 || draft.hireBike);
    const first = draft.riders[0];

    const pay = async () => {
        if (!first) return;
        if (total === 0) {
            const reply = await save(entriesApi.confirmFree);
            if (reply && isAwaitingApproval(reply.entry.status)) setAwaiting(true);
            else if (reply) navigate(`/success/${first.id}`);
            return;
        }
        navigate(`/payment/${first.id}`, { state: { entryId: draft.id } });
    };

    return (
        <RegistrationStepLayout
            stepLabel="Step 4 of 4"
            title="Review Registration"
            subtitle="Check the details, then pay with M-Pesa."
            footer={<StepFooter onBack={() => navigate(`${base}/riders`)} backLabel="Change details"
                next={full ? undefined : pay} nextLabel={total === 0 ? 'Confirm entry' : 'Continue to payment'} busy={busy} disabled={!draft.ready} />}
        >
            <div className="rg-stack">
                <ErrorNote message={errorCode === 'RIDER_CAP_REACHED' ? '' : error} />
                <Card label="Your entry">
                    <p className="rg-card-title">{circuit?.title ?? draft.circuitId} · {draft.type}{draft.teamName ? ` · ${draft.teamName}` : ''}</p>
                    <ul aria-label="Riders">
                        {draft.riders.map(r => (
                            <li key={r.id} className="rg-row">
                                <div className="rg-row-main">
                                    <span className="rg-text rg-strong">{fullName(r)}</span>
                                    <CategoryChip rider={r} />
                                </div>
                                <span className="rg-text">{kes(r.amount)}</span>
                            </li>
                        ))}
                    </ul>
                    {canHire && (
                        <label className="rg-check">
                            <input type="checkbox" checked={draft.hireBike} disabled={busy}
                                onChange={e => void save(() => entriesApi.saveHeader(headerOf(draft, { hireBike: e.target.checked })))} />
                            <span>Hire a bike for ride day ({kes(event!.bikeHirePrice)})</span>
                        </label>
                    )}
                    <p className="rg-total"><span>Total</span><span>{kes(total)}</span></p>
                    {draft.isMilitary && total === 0 && <p className="rg-text">Military entry: no payment. The organisers may check it before it is confirmed.</p>}
                </Card>
                <MissingList missing={draft.missing} title="Before you can pay" />
                {full && <WaitlistPanel draft={draft} busy={busy} onChange={call => void save(call)} />}
            </div>
        </RegistrationStepLayout>
    );
};

export default ReviewStep;
