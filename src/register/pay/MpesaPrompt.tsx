/**
 * The M-Pesa prompt: phone number, Send, then wait for the PIN. Used by the logged-in payment
 * page, the public pay-later page and the raffle; each gives its own `send` and `check`. When to
 * check and what counts as a failure is in promptMachine.ts, the words are in PromptWait.tsx.
 */
import { useState, type ReactNode } from 'react';
import { TagButton } from '../../kit';
import type { ReportItem, RiderReport } from '../../publicApi';
import { mpesaPhone, mpesaPhoneProblem } from '../fields';
import { PayCard, PhoneField } from './parts';
import { clock, type PayCheck } from './promptFlow';
import { isOut } from './promptMachine';
import { PaymentReport } from './PaymentReport';
import { PromptNote, PromptWait } from './PromptWait';
import { usePrompt } from './usePrompt';

export type { PayCheck } from './promptFlow';

export function MpesaPrompt({ amount, item, report, defaultPhone, send, check, onPaid, onRefused, children }: {
    amount: number;
    /** What is paid, for "I paid, but got no confirmation", and the report the page loaded with it. */
    item: ReportItem;
    report?: RiderReport | null;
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
    const prompt = usePrompt({ send, check, onPaid, onRefused, report });
    const { status, wait } = prompt;

    const start = () => {
        const problem = mpesaPhoneProblem(phone);
        setPhoneError(problem);
        if (problem) prompt.edit();
        else void prompt.start(mpesaPhone(phone));
    };

    return (
        <PayCard amount={amount}>
            <PaymentReport prompt={prompt} item={item} phone={phone}>
                {isOut(status) ? (
                    <>
                        <PromptWait prompt={prompt} onSend={start} />
                        {/* Money being checked: no other way to pay is offered. */}
                        {status !== 'checking' && children}
                    </>
                ) : (
                    <>
                        <PromptNote prompt={prompt} />
                        <PhoneField value={phone} onChange={v => { setPhone(v); setPhoneError(''); }} error={phoneError} />
                        <TagButton full onClick={start} waiting={status === 'sending'} disabled={wait > 0}>
                            {status === 'sending' ? 'Sending Prompt…'
                                : status === 'held' && wait > 0 ? `Try again in ${clock(wait)}`
                                    : status === 'idle' ? 'Send M-Pesa Prompt' : 'Retry Send Prompt'}
                        </TagButton>
                        {children}
                    </>
                )}
            </PaymentReport>
        </PayCard>
    );
}
