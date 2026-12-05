/**
 * /payment/<rider id>: pay for an entry with M-Pesa. Reached from the review step and from
 * "Pay" in the account. Offers the pay-later link (an SMS to pay from another phone or later),
 * and the waitlist when the ride filled up meanwhile.
 */
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { entriesApi, registrationsApi, type Draft, type RegistrationView } from '../../publicApi';
import { fullName } from '../fields';
import { ErrorNote } from '../ui';
import { WaitlistPanel } from '../WaitlistPanel';
import { MpesaPrompt, type PayCheck } from './MpesaPrompt';
import { PayLater } from './PayLater';

const PAID = ['PAID', 'CONFIRMED', 'COMPLEMENTARY'];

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
    const [busy, setBusy] = useState(false);
    const [waitError, setWaitError] = useState('');

    useEffect(() => {
        let live = true;
        registrationsApi.get(regId)
            .then(r => {
                if (!live) return;
                if (PAID.includes(r.registration.status)) navigate(`/success/${regId}`, { replace: true });
                setReg(r.registration);
            })
            .catch((e: unknown) => { if (live) setLoadError(e instanceof Error ? e.message : 'Could not load this entry.'); });
        void draftHolding(regId).then(d => { if (live) { setDraft(d); setDraftChecked(true); } });
        return () => { live = false; };
    }, [regId, navigate]);

    const check = async (): Promise<PayCheck> => {
        const { registration: r } = await registrationsApi.get(regId);
        if (PAID.includes(r.status)) return { state: 'paid' };
        if (r.payload.paymentFailed) return { state: 'failed', reason: r.payload.paymentFailureReason || 'the payment was not completed' };
        return { state: 'pending' };
    };

    const waitlist = async (call: () => Promise<{ draft: Draft }>) => {
        setBusy(true);
        setWaitError('');
        try { setDraft((await call()).draft); } catch (e) { setWaitError(e instanceof Error ? e.message : 'Please try again.'); } finally { setBusy(false); }
    };

    const who = reg ? (reg.type === 'team' ? reg.payload.teamDetails?.teamName : reg.riders.map(fullName).join(', ')) : '';
    const entryId = draft?.id ?? stateEntryId;

    return (
        <div className="py-page">
            <div className="py-inner">
                <div className="py-header">
                    <div className="py-label-row" style={{ justifyContent: 'center' }}>
                        <div className="py-label-line" /><span className="py-eyebrow">Payment</span><div className="py-label-line" />
                    </div>
                    <h1 className="py-header-title">Complete <span>Payment!</span></h1>
                    {reg && <p className="py-reg-id">{reg.circuitId.toUpperCase()} · {who}</p>}
                </div>
                <ErrorNote message={loadError} />
                {reg && draftChecked && (full && draft ? (
                    <WaitlistPanel draft={draft} busy={busy} error={waitError} onChange={call => void waitlist(call)} />
                ) : (
                    <MpesaPrompt
                        amount={reg.pricing.totalAmount}
                        defaultPhone={reg.phoneNumber || draft?.guardian?.phone}
                        send={phone => registrationsApi.pay(regId, phone)}
                        check={check}
                        onPaid={() => navigate(`/success/${regId}`)}
                        onRefused={code => setFull(code === 'RIDER_CAP_REACHED')}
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
