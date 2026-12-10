import { Link, useNavigate } from 'react-router-dom';
import RegistrationStepLayout from '../components/registration/ui/RegistrationStepLayout';
import { useCurrentEvent } from '../hooks/useCurrentEvent';
import { entriesApi } from '../publicApi';
import { useDraft } from './DraftContext';
import { fullName, headerChange, isAwaitingApproval, kes } from './fields';
import { CategoryChip } from './riders/RiderCard';
import { Card, ErrorNote, MissingList, StepFooter } from './ui';
import { clock } from './pay/promptFlow';
import { WaitlistPanel } from './WaitlistPanel';

/** Step 4: what is being paid for, what is still missing, then pay (or wait, when the ride is full). */
const ReviewStep = () => {
    const { event } = useCurrentEvent();
    const { draft, base, save, busy, error, errorCode, wait, militaryReset } = useDraft();
    const navigate = useNavigate();
    if (!draft) return null;
    const awaiting = isAwaitingApproval(draft);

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
            if (reply) navigate(`/success/${first.id}`);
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
                next={full ? undefined : pay} busy={busy} disabled={!draft.ready || wait > 0}
                nextLabel={wait > 0 ? `Try again in ${clock(wait)}` : total === 0 ? 'Confirm entry' : 'Continue to payment'} />}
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
                                onChange={e => void save(() => entriesApi.saveHeader(headerChange(draft, { hireBike: e.target.checked })))} />
                            <span>Hire a bike for ride day ({kes(event!.bikeHirePrice)})</span>
                        </label>
                    )}
                    <p className="rg-total"><span>Total</span><span>{kes(total)}</span></p>
                    {draft.military?.status === 'APPROVED' && <p className="rg-text">Military entry approved: no payment.</p>}
                    {draft.military?.status === 'REJECTED' && (
                        <p className="rg-text">The organisers could not approve the military entry, so the normal price applies.{draft.military.note ? ` Their note: ${draft.military.note}` : ''}</p>
                    )}
                </Card>
                {awaiting && (
                    <Card label="Waiting for approval">
                        {militaryReset && <p className="rg-text rg-strong">You changed the riders, entry type or circuit after it was approved, so the organisers need to check it again.</p>}
                        <p className="rg-text">The organisers check every military entry. Once they approve it, the entry is free and you can confirm it here. We will let you know by SMS and email. Everything is saved, so you can close this page. Changing the riders, entry type or circuit after approval sends it back for checking.</p>
                        <Link to="/account" className="rd4-cta-btn" style={{ alignSelf: 'flex-start' }}>My account</Link>
                    </Card>
                )}
                <MissingList missing={awaiting ? draft.missing.filter(m => m.code !== 'MILITARY_PENDING') : draft.missing} title="Before you can pay" />
                {full && <WaitlistPanel draft={draft} busy={busy} onChange={call => void save(call)} />}
            </div>
        </RegistrationStepLayout>
    );
};

export default ReviewStep;
