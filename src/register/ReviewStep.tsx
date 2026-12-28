import { useNavigate } from 'react-router-dom';
import { useCurrentEvent } from '../hooks/useCurrentEvent';
import { CheckRow } from '../kit';
import { entriesApi } from '../publicApi';
import { useDraft } from './DraftContext';
import { fullName, headerChange, kes } from './fields';
import { CategoryChip } from './riders/RiderCard';
import StepFrame from './StepFrame';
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
        <StepFrame
            step={4}
            title="Review Registration"
            lead={total === 0 ? 'Check the details, then confirm.' : <>Check the details, then pay with <span className="k-nowrap">M-Pesa</span>.</>}
            footer={<StepFooter summary={`${draft.riders.length} rider${draft.riders.length === 1 ? '' : 's'} · ${circuit?.title ?? draft.circuitId}`} total={kes(total)}
                onBack={() => navigate(`${base}/riders`)} backLabel="Change details"
                next={full ? undefined : pay} busy={busy} disabled={!draft.ready || wait > 0}
                nextLabel={wait > 0 ? `Try again in ${clock(wait)}` : total === 0 ? 'Confirm entry' : split ? 'Send payment links' : 'Continue to payment'} />}
        >
            <ErrorNote message={errorCode === 'RIDER_CAP_REACHED' ? '' : error} />
            <Card label="Your entry">
                <div>
                    <p className="r27-title">{draft.teamName || (circuit?.title ?? draft.circuitId)}</p>
                    <p className="r27-text">{draft.teamName ? `${circuit?.title ?? draft.circuitId} · ` : ''}{circuit ? `${circuit.distanceKm} KM · ` : ''}{draft.type[0].toUpperCase() + draft.type.slice(1)} entry</p>
                </div>
                {draft.riders.length > 0 && (
                    <ul aria-label="Riders" className="r27-list">
                        {draft.riders.map(r => (
                            <li key={r.id} className="r27-row">
                                <div className="r27-row__main">
                                    <span className="r27-name">{fullName(r)}</span>
                                    <CategoryChip rider={r} />
                                </div>
                                <span className="k-nowrap">{kes(r.amount)}</span>
                            </li>
                        ))}
                    </ul>
                )}
                {canHire && (
                    <fieldset disabled={busy} style={{ border: 0, margin: 0, padding: 0 }}>
                        <CheckRow checked={draft.hireBike} onChange={hireBike => void save(() => entriesApi.saveHeader(headerChange(draft, { hireBike })))}>
                            Hire a bike for ride day ({kes(event!.bikeHirePrice)})
                        </CheckRow>
                    </fieldset>
                )}
                <p className="r27-total"><span>Total</span><b>{kes(total)}</b></p>
                {draft.isMilitary && total === 0 && <p className="r27-text">Military entry: no payment.</p>}
            </Card>
            {draft.type === 'team' && total > 0 && <PayModeChoice draft={draft} busy={busy} onChange={call => void save(call)} />}
            <MissingList missing={draft.missing} title="Before you can pay" />
            {full && <WaitlistPanel draft={draft} busy={busy} onChange={call => void save(call)} />}
        </StepFrame>
    );
};

export default ReviewStep;
