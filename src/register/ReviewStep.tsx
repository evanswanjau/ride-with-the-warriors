import { useNavigate } from 'react-router-dom';
import RegistrationStepLayout from '../components/registration/ui/RegistrationStepLayout';
import { useCurrentEvent } from '../hooks/useCurrentEvent';
import { entriesApi } from '../publicApi';
import { useDraft } from './DraftContext';
import { fullName, headerChange, kes } from './fields';
import { CategoryChip } from './riders/RiderCard';
import { Card, ErrorNote, MissingList, StepFooter } from './ui';
import { PayModeChoice } from './PayModeChoice';
import { clock } from './pay/promptFlow';
import { WaitlistPanel } from './WaitlistPanel';

/** Step 4: what is being paid for, what is still missing, then pay (or wait, when the ride is full). */
const ReviewStep = () => {
    const { event } = useCurrentEvent();
    const { draft, base, save, busy, error, errorCode, wait } = useDraft();
    const navigate = useNavigate();
    if (!draft) return null;

    const circuit = event?.circuits.find(c => c.id === draft.circuitId);
    const total = draft.pricing?.totalAmount ?? 0;
    const left = event?.ridersLeft ?? null;
    const full = !!draft.waitlist || errorCode === 'RIDER_CAP_REACHED' || (left !== null && left < Math.max(draft.riders.length, 1));
    const canHire = !!event?.bikeHirePrice && (event.bikesLeft === null || event.bikesLeft > 0 || draft.hireBike);
    const first = draft.riders[0];

    // Each rider of the team pays their own share, from the link the captain sends here.
    const split = draft.type === 'team' && draft.payMode === 'EACH' && total > 0;

    const pay = async () => {
        if (!first) return;
        if (total === 0) {
            const reply = await save(entriesApi.confirmFree);
            if (reply) navigate(`/success/${first.id}`);
            return;
        }
        if (split) {
            const sent = await save(() => entriesApi.shareLinks(draft.id));
            if (sent) navigate(`/account/entries/${encodeURIComponent(draft.code ?? first.id)}?year=${draft.eventYear}`);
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
                nextLabel={wait > 0 ? `Try again in ${clock(wait)}` : total === 0 ? 'Confirm entry' : split ? 'Send payment links' : 'Continue to payment'} />}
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
                    {draft.isMilitary && total === 0 && <p className="rg-text">Military entry: no payment.</p>}
                </Card>
                {draft.type === 'team' && total > 0 && <PayModeChoice draft={draft} busy={busy} onChange={call => void save(call)} />}
                <MissingList missing={draft.missing} title="Before you can pay" />
                {full && <WaitlistPanel draft={draft} busy={busy} onChange={call => void save(call)} />}
            </div>
        </RegistrationStepLayout>
    );
};

export default ReviewStep;
