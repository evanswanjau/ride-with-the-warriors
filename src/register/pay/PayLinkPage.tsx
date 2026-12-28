/**
 * /pay/<token>: the pay-later link from an SMS. No login: the link is the key. Shows what is
 * being paid for, then the M-Pesa prompt; once paid, the riders' bib numbers.
 */
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BibTag, Card, Em, Eyebrow, TextLink } from '../../kit';
import { payLinksApi, type PayLinkEntry } from '../../publicApi';
import { isPaid } from '../../portal/format';
import { Frame27 } from '../Frame27';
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
        if (e.paymentFailed) return { state: 'failed', reason: e.paymentFailureReason || 'the payment was not completed', report: e.paymentReport ?? null };
        return { state: 'pending', report: e.paymentReport ?? null };
    };

    /** Paid (here, or elsewhere: ALREADY_PAID): show the entry as the server has it now. */
    const reload = () => void payLinksApi.get(token).then(r => setEntry(r.entry)).catch(() => undefined);

    const paid = entry && isPaid(entry.status);
    const who = entry ? (entry.teamName ?? entry.riders.map(r => r.firstName).join(', ')) : '';

    return (
        <Frame27
            eyebrow={entry?.eventName ?? 'Payment'}
            title={paid ? <>You're <Em>In!</Em></> : entry?.share ? <>Pay Your <Em>Share!</Em></> : <>Complete <Em>Payment!</Em></>}
            lead={entry && (
                <>
                    <p>{entry.circuitId.toUpperCase()} · {who}</p>
                    {entry.share && !paid && <p>{entry.riders[0]?.firstName}, this pays for you only. Your bib comes once it is paid.</p>}
                </>
            )}
        >
            <ErrorNote message={error} />
            {entry?.status === 'CANCELLED' && <Card className="r27-card"><p role="status">This entry was cancelled, so it cannot be paid.</p></Card>}
            {entry && entry.status !== 'CANCELLED' && (paid ? (
                <Card edge className="r27-card">
                    <Eyebrow>Payment received</Eyebrow>
                    <ul className="r27-list" aria-label="Riders">
                        {entry.riders.map((r, i) => (
                            <li key={i} className="r27-row">
                                <div>
                                    <p className="r27-name">{r.firstName}</p>
                                    {r.category && <p className="r27-text">{r.category}</p>}
                                </div>
                                <BibTag number={r.bibNumber} />
                            </li>
                        ))}
                    </ul>
                </Card>
            ) : (
                <MpesaPrompt amount={entry.amount} item={{ payToken: token }} report={entry.paymentReport} send={phone => payLinksApi.pay(token, phone)} check={check} onPaid={reload} />
            ))}
            <p className="r27-foot"><TextLink to="/login?next=/account">Log in to see your entry</TextLink></p>
        </Frame27>
    );
};

export default PayLinkPage;
