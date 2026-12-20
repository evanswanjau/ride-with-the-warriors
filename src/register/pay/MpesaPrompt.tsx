/**
 * The M-Pesa prompt: phone number, Send, then wait for the
 * PIN. Failure says why and offers a clear retry. Used by the logged-in payment page and the
 * public pay-later page; each gives its own `send` and `check`.
 *
 * One prompt at a time: the button is locked while a send is on its way, and when the server
 * says a prompt is already out (PAYMENT_IN_PROGRESS) the page waits for it (and keeps checking)
 * before offering a new one. A re-send first checks that the entry was not paid meanwhile, and
 * an entry that turns out to be paid (ALREADY_PAID) goes to `onPaid`. When the places left are
 * held by other riders' prompts (PLACES_HELD), it says so and offers a retry after the time the
 * server gives. Checks stop when the page closes.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { TagButton } from '../../kit';
import { mpesaPhone, mpesaPhoneProblem } from '../fields';
import { LinkButton } from '../ui';
import { PayAlert, PayCard, PhoneField, Waiting } from './parts';
import { clock, FAST_POLLS, nextPollDelay, sendPrompt, type PayCheck } from './promptFlow';

export type { PayCheck } from './promptFlow';

type Status = 'idle' | 'sending' | 'waiting' | 'busy' | 'held' | 'failed';

const LATE = "We haven't heard back from M-Pesa yet. If you entered your PIN, this page updates by itself when the payment arrives; otherwise send the prompt again.";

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
    // A filled-in number from another network is said at once; it stays in the box to be changed.
    const [phoneError, setPhoneError] = useState(defaultPhone ? mpesaPhoneProblem(defaultPhone) : '');
    const [status, setStatusState] = useState<Status>('idle');
    const statusRef = useRef<Status>('idle');
    const setStatus = (s: Status) => { statusRef.current = s; setStatusState(s); };
    /** Seconds before a new prompt may be sent (one is already out, or the places are held). */
    const [wait, setWait] = useState(0);
    const sending = useRef(false);
    /** A prompt went out from this page (or one was already out): a re-send checks first. */
    const sent = useRef(false);
    const [error, setError] = useState('');
    const polls = useRef(0);
    const since = useRef(0);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    /** False once the page has closed: a late reply then changes nothing and goes nowhere. */
    const alive = useRef(true);

    const stop = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
    useEffect(() => {
        alive.current = true;
        return () => { alive.current = false; stop(); };
    }, []);
    useEffect(() => {
        if (wait <= 0) return;
        const id = setTimeout(() => setWait(w => w - 1), 1000);
        return () => clearTimeout(id);
    }, [wait]);

    const poll = async () => {
        timer.current = null;
        polls.current += 1;
        const result = await check().catch((): PayCheck => ({ state: 'pending' }));
        if (!alive.current) return;
        if (result.state === 'paid') { onPaid(); return; }
        if (result.state === 'failed') {
            setStatus('failed');
            setError(`Payment not completed: ${result.reason}. Check your phone and try again.`);
            return;
        }
        // After the fast checks, offer a new prompt but keep checking slowly while the page is open.
        if (statusRef.current === 'waiting' && polls.current === FAST_POLLS) {
            setStatus('failed');
            setError(LATE);
        }
        const delay = nextPollDelay(polls.current, since.current);
        if (delay !== null) timer.current = setTimeout(() => void poll(), delay);
    };

    const watch = () => {
        stop();
        polls.current = 0;
        since.current = new Date().getTime();
        timer.current = setTimeout(() => void poll(), 1000);
    };

    const start = async () => {
        if (sending.current || wait > 0) return;
        const problem = mpesaPhoneProblem(phone);
        setPhoneError(problem);
        if (problem) { setError(''); return; }
        const p = mpesaPhone(phone);
        sending.current = true;
        setStatus('sending');
        setError('');
        const outcome = await sendPrompt(() => send(p), sent.current ? check : undefined);
        sending.current = false;
        if (!alive.current) return;
        switch (outcome.kind) {
            case 'paid':
                onPaid();
                return;
            case 'sent':
                sent.current = true;
                setStatus('waiting');
                watch();
                return;
            case 'busy':
                sent.current = true;
                setStatus('busy');
                setWait(outcome.wait);
                watch();
                return;
            case 'held':
                setStatus('held');
                setWait(outcome.wait);
                setError(outcome.message);
                return;
            case 'refused':
                setStatus('failed');
                setError(outcome.message);
                if (outcome.code) onRefused?.(outcome.code);
        }
    };

    const waiting = status === 'waiting' || status === 'busy';
    if (waiting) {
        return (
            <PayCard amount={amount}>
                {status === 'busy' ? (
                    <Waiting title="A payment prompt is already on your phone">
                        Enter your <strong className="k-nowrap">M-Pesa PIN</strong> on it; this page updates by itself. If it has gone from your phone, you can send a new one {wait > 0 ? `in ${wait} seconds` : 'now'}.
                    </Waiting>
                ) : (
                    <Waiting title="Prompt Sent!">
                        Check your phone and enter your <strong className="k-nowrap">M-Pesa PIN</strong>. This page updates by itself.
                    </Waiting>
                )}
                {status === 'busy' ? (
                    <TagButton variant="outline" full disabled={wait > 0} onClick={() => void start()}>
                        {wait > 0 ? `Send a new prompt in ${wait}s` : 'Send a new prompt'}
                    </TagButton>
                ) : (
                    <LinkButton onClick={() => setStatus('idle')}>Didn't receive the prompt? Send again</LinkButton>
                )}
                {children}
            </PayCard>
        );
    }

    return (
        <PayCard amount={amount}>
            {error && (status === 'held'
                ? <div className="r27-held" role="alert"><strong>Please wait</strong><p>{error}</p></div>
                : <PayAlert>{error}</PayAlert>)}
            <PhoneField value={phone} onChange={v => { setPhone(v); setPhoneError(''); }} error={phoneError} />
            <TagButton full onClick={() => void start()} waiting={status === 'sending'} disabled={wait > 0}>
                {status === 'sending' ? 'Sending Prompt…'
                    : status === 'held' && wait > 0 ? `Try again in ${clock(wait)}`
                        : status === 'failed' || status === 'held' ? 'Retry Send Prompt' : 'Send M-Pesa Prompt'}
            </TagButton>
            {children}
        </PayCard>
    );
}
