/**
 * The M-Pesa prompt, in the 2026 payment page's look: phone number, Send, then wait for the
 * PIN. Failure says why and offers a clear retry. Used by the logged-in payment page and the
 * public pay-later page; each gives its own `send` and `check`.
 */
import '../../styles/registration/PaymentPage.css';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AiOutlineMobile, AiOutlineWarning } from 'react-icons/ai';
import { PublicApiError } from '../../publicApi';
import { isMpesaPhone, kes, mpesaPhone } from '../fields';

export type PayCheck = { state: 'paid' } | { state: 'failed'; reason: string } | { state: 'pending' };

const POLL_MS = 3000;
/** About a minute and a half: M-Pesa prompts expire after about a minute. */
const MAX_POLLS = 30;

export function MpesaPrompt({ amount, defaultPhone, send, check, onPaid, onRefused, children }: {
    amount: number;
    defaultPhone?: string | null;
    send: (phone: string) => Promise<unknown>;
    check: () => Promise<PayCheck>;
    onPaid: () => void;
    /** A refusal before any prompt was sent (e.g. RIDER_CAP_REACHED). */
    onRefused?: (code: string) => void;
    /** Shown under the button: the pay-later link. */
    children?: ReactNode;
}) {
    const [phone, setPhone] = useState(defaultPhone ? mpesaPhone(defaultPhone) : '');
    const [status, setStatus] = useState<'idle' | 'sending' | 'waiting' | 'failed'>('idle');
    const [error, setError] = useState('');
    const polls = useRef(0);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

    const poll = async () => {
        polls.current += 1;
        const result = await check().catch((): PayCheck => ({ state: 'pending' }));
        if (result.state === 'paid') { onPaid(); return; }
        if (result.state === 'failed') {
            setStatus('failed');
            setError(`Payment not completed: ${result.reason}. Check your phone and try again.`);
            return;
        }
        if (polls.current >= MAX_POLLS) {
            setStatus('failed');
            setError("We haven't heard back from M-Pesa. If you entered your PIN, the payment will show here shortly; otherwise send the prompt again.");
            return;
        }
        timer.current = setTimeout(() => void poll(), POLL_MS);
    };

    const start = async () => {
        const p = mpesaPhone(phone);
        if (!isMpesaPhone(p)) { setError('Enter a Safaricom number, e.g. 0712345678 or 254712345678.'); return; }
        setStatus('sending');
        setError('');
        try {
            await send(p);
            polls.current = 0;
            setStatus('waiting');
            timer.current = setTimeout(() => void poll(), POLL_MS / 3);
        } catch (e) {
            setStatus('failed');
            setError(e instanceof Error ? e.message : 'The prompt could not be sent. Try again.');
            if (e instanceof PublicApiError) onRefused?.(e.code);
        }
    };

    const waiting = status === 'waiting';
    return (
        <div className="py-panel">
            <div className="py-left">
                <div className="py-mpesa-header">
                    <div>
                        <div className="py-mpesa-title">M-Pesa Prompt</div>
                        <div className="py-mpesa-sub">{waiting ? 'Waiting for PIN entry' : 'Instant mobile payment'}</div>
                    </div>
                </div>
                {waiting ? (
                    <div className="py-pending-box" role="status">
                        <div className="py-pending-spinner" />
                        <div className="py-pending-title">Prompt Sent!</div>
                        <p className="py-pending-body">Check your phone and enter your <strong>M-Pesa PIN</strong>. This page updates by itself.</p>
                    </div>
                ) : (
                    <div>
                        <label className="py-input-label" htmlFor="mpesa-phone">M-Pesa phone number</label>
                        <input id="mpesa-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)}
                            placeholder="07XX XXX XXX  or  254XXXXXXXXX" className="py-phone-input" />
                        <p className="py-input-hint">Accepts 07XX, +254, or 254 format</p>
                        {error && (
                            <div className="py-error" role="alert" style={{ marginTop: 14 }}>
                                <AiOutlineWarning className="py-error-icon" />
                                <span className="py-error-text">{error}</span>
                            </div>
                        )}
                    </div>
                )}
            </div>
            <div className="py-right">
                <div className="py-amount-box">
                    <div>
                        <div className="py-amount-label">Total Due</div>
                        <div className="py-amount-value">{kes(amount)}</div>
                    </div>
                </div>
                {waiting ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div className="py-awaiting"><div className="py-awaiting-dot" /><div className="py-awaiting-dot" /><div className="py-awaiting-dot" />Awaiting Confirmation</div>
                        <button type="button" className="py-retry-btn" onClick={() => { if (timer.current) clearTimeout(timer.current); setStatus('idle'); }}>
                            Didn't receive the prompt? Send again
                        </button>
                    </div>
                ) : (
                    <button type="button" onClick={() => void start()} disabled={status === 'sending'} className={`py-submit${status === 'failed' ? ' error' : ''}`}>
                        {status === 'sending' ? <><div className="py-btn-spinner" /><span>Sending Prompt…</span></>
                            : <><span>{status === 'failed' ? 'Retry Send Prompt' : 'Send M-Pesa Prompt'}</span><AiOutlineMobile /></>}
                    </button>
                )}
                {children}
            </div>
        </div>
    );
}
