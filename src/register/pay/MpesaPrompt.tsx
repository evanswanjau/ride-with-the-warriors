/**
 * The M-Pesa prompt: phone number, Send, then wait for the PIN. Used by the logged-in payment
 * page, the public pay-later page and the raffle; each gives its own `send` and `check`. When to
 * check and what counts as a failure is in promptMachine.ts, the words are in PromptWait.tsx.
 */
import { useState, type ReactNode } from 'react';
import { TagButton } from '../../kit';
import { mpesaPhone, mpesaPhoneProblem } from '../fields';
import { PayCard, PhoneField } from './parts';
import { clock, type PayCheck } from './promptFlow';
import { isOut } from './promptMachine';
import { PromptNote, PromptWait } from './PromptWait';
import { usePrompt } from './usePrompt';

export type { PayCheck } from './promptFlow';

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
    const prompt = usePrompt({ send, check, onPaid, onRefused });
    const { status, wait } = prompt;

    const start = () => {
        const problem = mpesaPhoneProblem(phone);
        setPhoneError(problem);
        if (problem) prompt.edit();
        else void prompt.start(mpesaPhone(phone));
    };

    if (isOut(status)) {
        return (
            <PayCard amount={amount}>
                <PromptWait prompt={prompt} onSend={start} />
                {/* Money being checked: no other way to pay is offered. */}
                {status !== 'checking' && children}
            </PayCard>
        );
    }

    return (
        <PayCard amount={amount}>
            <PromptNote prompt={prompt} />
            <PhoneField value={phone} onChange={v => { setPhone(v); setPhoneError(''); }} error={phoneError} />
            <TagButton full onClick={start} waiting={status === 'sending'} disabled={wait > 0}>
                {status === 'sending' ? 'Sending Prompt…'
                    : status === 'held' && wait > 0 ? `Try again in ${clock(wait)}`
                        : status === 'idle' ? 'Send M-Pesa Prompt' : 'Retry Send Prompt'}
            </TagButton>
            {children}
        </PayCard>
    );
}
