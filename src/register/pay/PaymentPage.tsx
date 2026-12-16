/**
 * /payment/<rider id>: pay for an entry with M-Pesa. Reached from the review step and from
 * "Pay" in the account. Offers the pay-later link (an SMS to pay from another phone or later),
 * and the waitlist when the ride filled up meanwhile. Goes to the success page only once the
 * server says the entry is paid; an entry with nothing to pay, or not ready, links back to its
 * review step.
 */
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { entriesApi, registrationsApi, type Draft, type RegistrationView } from '../../publicApi';
import { isPaid } from '../../portal/format';
import { fullName } from '../fields';
import { ErrorNote } from '../ui';
import { WaitlistPanel } from '../WaitlistPanel';
import { MpesaPrompt, type PayCheck } from './MpesaPrompt';
import { PayLater } from './PayLater';

/** Refusals that the review step settles: a free entry is confirmed there, an incomplete one finished. */
const TO_REVIEW: Record<string, string> = {
    NO_PAYMENT_NEEDED: 'This entry has nothing to pay. Confirm it on the review page.',
    SPLIT_PAYMENT: 'Each rider of this team pays their own share. Send them their links on the review page.',
    ENTRY_INCOMPLETE: 'This entry is not ready to pay yet. Finish it on the review page.',
};

/** The account's draft, when this rider row is on it (the pay-later link and the waitlist need it). */
async function draftHolding(regId: string): Promise<Draft | null> {
    const { draft } = await entriesApi.draft().catch(() => ({ draft: null }));
    return draft?.riders.some(r => r.id === regId) ? draft : null;
}

const PaymentPage = () => {
    const { regId = '' } = useParams();
    const navigate = useNavigate();
    const stateEntryId = (useLocation().state as { entryId?: string } | null)?.entryId;
    const [reg, setReg] = useState<RegistrationView | null>(null);
    const [draft, setDraft] = useState<Draft | null>(null);
    // The prompt waits for the draft lookup, so a family's guardian phone is filled in.
    const [draftChecked, setDraftChecked] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [full, setFull] = useState(false);
    const [refusal, setRefusal] = useState('');
    const [busy, setBusy] = useState(false);
    const [waitError, setWaitError] = useState('');

    useEffect(() => {
        let live = true;
        registrationsApi.get(regId)
            .then(r => {
                if (!live) return;
                if (isPaid(r.registration.status)) navigate(`/success/${regId}`, { replace: true });
                setReg(r.registration);
            })
            .catch((e: unknown) => { if (live) setLoadError(e instanceof Error ? e.message : 'Could not load this entry.'); });
        void draftHolding(regId).then(d => { if (live) { setDraft(d); setDraftChecked(true); } });
        return () => { live = false; };
    }, [regId, navigate]);

    const check = async (): Promise<PayCheck> => {
        const { registration: r } = await registrationsApi.get(regId);
        if (isPaid(r.status)) return { state: 'paid' };
        if (r.payload.paymentFailed) return { state: 'failed', reason: r.payload.paymentFailureReason || 'the payment was not completed' };
        return { state: 'pending' };
    };

    const waitlist = async (call: () => Promise<{ draft: Draft }>) => {
        setBusy(true);
        setWaitError('');
        try { setDraft((await call()).draft); } catch (e) { setWaitError(e instanceof Error ? e.message : 'Please try again.'); } finally { setBusy(false); }
    };

    /** The server says the entry is paid (or was paid elsewhere): show its real state before success. */
    const paid = async () => {
        const fresh = await registrationsApi.get(regId).then(r => r.registration).catch(() => null);
        if (fresh && isPaid(fresh.status)) navigate(`/success/${regId}`);
        else if (fresh) setReg(fresh);
    };

    const refused = (code: string) => {
        setFull(code === 'RIDER_CAP_REACHED');
        setRefusal(TO_REVIEW[code] ? code : '');
    };

    const reviewPath = draft?.isMilitary ? '/military/register/review' : '/register/review';
    const free = reg?.status === 'UNPAID' && reg.pricing.totalAmount === 0;
    const who = reg ? (reg.type === 'team' ? reg.payload.teamDetails?.teamName : reg.riders.map(fullName).join(', ')) : '';
    const each = reg?.type === 'team' && reg.payMode === 'EACH';
    // A whole-team pay link does not fit a team paying rider by rider.
    const entryId = each ? undefined : draft?.id ?? stateEntryId;
    const rider = reg?.riders.find(r => r.id === regId);
    // Not sent yet: the captain sends every rider their link from the review step.
    const review = refusal || (free ? 'NO_PAYMENT_NEEDED' : each && draft ? 'SPLIT_PAYMENT' : '');

    return (
        <div className="py-page">
            <div className="py-inner">
                <div className="py-header">
                    <div className="py-label-row" style={{ justifyContent: 'center' }}>
                        <div className="py-label-line" /><span className="py-eyebrow">Payment</span><div className="py-label-line" />
                    </div>
                    <h1 className="py-header-title">Complete <span>Payment!</span></h1>
                    {reg && <p className="py-reg-id">{reg.circuitId.toUpperCase()} · {who}</p>}
                    {each && !review && rider && <p className="py-reg-id">{fullName(rider)}'s share</p>}
                </div>
                <ErrorNote message={loadError} />
                {reg && reg.status === 'CANCELLED' && (
                    <p className="py-reg-id" role="status">This entry was cancelled, so it cannot be paid. See <Link to="/account" className="py-back-link">My account</Link>.</p>
                )}
                {reg && review && (
                    <p className="py-reg-id" role="status">
                        {TO_REVIEW[review]}{' '}
                        <Link to={reviewPath} className="py-back-link">{review === 'NO_PAYMENT_NEEDED' ? 'Confirm entry' : review === 'SPLIT_PAYMENT' ? 'Send payment links' : 'Finish your entry'}</Link>
                    </p>
                )}
                {reg && reg.status === 'UNPAID' && !review && draftChecked && (full && draft ? (
                    <WaitlistPanel draft={draft} busy={busy} error={waitError} onChange={call => void waitlist(call)} />
                ) : (
                    <MpesaPrompt
                        amount={reg.pricing.totalAmount}
                        defaultPhone={reg.phoneNumber || draft?.guardian?.phone}
                        send={phone => registrationsApi.pay(regId, phone)}
                        check={check}
                        onPaid={() => void paid()}
                        onRefused={refused}
                    >
                        {entryId && <PayLater entryId={entryId} />}
                    </MpesaPrompt>
                ))}
                <p style={{ textAlign: 'center', marginTop: 16 }}><Link to="/account" className="py-back-link">My account</Link></p>
            </div>
        </div>
    );
};

export default PaymentPage;
