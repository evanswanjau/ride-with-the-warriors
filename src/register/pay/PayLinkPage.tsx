/**
 * /pay/<token>: the pay-later link from an SMS. No login: the link is the key. Shows what is
 * being paid for, then the M-Pesa prompt; once paid, the riders' bib numbers.
 */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { payLinksApi, type PayLinkEntry } from '../../publicApi';
import { isPaid } from '../../portal/format';
import { ErrorNote } from '../ui';
import { MpesaPrompt, type PayCheck } from './MpesaPrompt';

const PayLinkPage = () => {
    const { token = '' } = useParams();
    const [entry, setEntry] = useState<PayLinkEntry | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let live = true;
        payLinksApi.get(token)
            .then(r => { if (live) setEntry(r.entry); })
            .catch((e: unknown) => { if (live) setError(e instanceof Error ? e.message : 'This payment link could not be opened.'); });
        return () => { live = false; };
    }, [token]);

    const check = async (): Promise<PayCheck> => {
        const { entry: e } = await payLinksApi.get(token);
        if (isPaid(e.status)) { setEntry(e); return { state: 'paid' }; }
        if (e.paymentFailed) return { state: 'failed', reason: e.paymentFailureReason || 'the payment was not completed' };
        return { state: 'pending' };
    };

    /** Paid (here, or elsewhere: ALREADY_PAID): show the entry as the server has it now. */
    const reload = () => void payLinksApi.get(token).then(r => setEntry(r.entry)).catch(() => undefined);

    const paid = entry && isPaid(entry.status);
    const who = entry ? (entry.teamName ?? entry.riders.map(r => r.firstName).join(', ')) : '';

    return (
        <div className="py-page">
            <div className="py-inner">
                <div className="py-header">
                    <div className="py-label-row" style={{ justifyContent: 'center' }}>
                        <div className="py-label-line" /><span className="py-eyebrow">{entry?.eventName ?? 'Payment'}</span><div className="py-label-line" />
                    </div>
                    <h1 className="py-header-title">{paid ? <>You're <span>In!</span></> : entry?.share ? <>Pay Your <span>Share!</span></> : <>Complete <span>Payment!</span></>}</h1>
                    {entry && <p className="py-reg-id">{entry.circuitId.toUpperCase()} · {who}</p>}
                    {entry?.share && !paid && <p className="py-reg-id">{entry.riders[0]?.firstName}, this pays for you only. Your bib comes once it is paid.</p>}
                </div>
                <ErrorNote message={error} />
                {entry?.status === 'CANCELLED' && <p className="py-reg-id" role="status">This entry was cancelled, so it cannot be paid.</p>}
                {entry && entry.status !== 'CANCELLED' && (paid ? (
                    <ul className="py-steps" aria-label="Riders">
                        {entry.riders.map((r, i) => (
                            <li key={i} className="py-step">
                                <div className="py-step-num">{r.bibNumber ?? '—'}</div>
                                <p className="py-step-text">{r.firstName}{r.category ? ` · ${r.category}` : ''}</p>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <MpesaPrompt amount={entry.amount} send={phone => payLinksApi.pay(token, phone)} check={check} onPaid={reload} />
                ))}
                <p style={{ textAlign: 'center', marginTop: 16 }}><Link to="/login?next=/account" className="py-back-link">Log in to see your entry</Link></p>
            </div>
        </div>
    );
};

export default PayLinkPage;
