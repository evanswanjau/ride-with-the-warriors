/**
 * What a page shows for an M-Pesa prompt (usePrompt.ts), in one set of words for every payment.
 * PromptWait stands in place of the form while a payment may still arrive; PromptNote goes above
 * the form and says what happened. Only a clear "no" is shown as an error.
 */
import type { ReactNode } from 'react';
import { Eyebrow, Headline, TagButton, WaitDot } from '../../kit';
import { LinkButton } from '../ui';
import { PayAlert } from './parts';
import type { PromptState, PromptStatus } from './promptMachine';
import type { Prompt } from './usePrompt';

const PIN = <strong className="k-nowrap">M-Pesa PIN</strong>;
const MPESA = <span className="k-nowrap">M-Pesa</span>;

function words(status: PromptStatus, wait: number): [title: string, body: ReactNode] {
    switch (status) {
        case 'busy':
            return ['A payment prompt is already on your phone', <>Enter your {PIN} on it; this page updates by itself. If it has gone from your phone, you can send a new one {wait > 0 ? `in ${wait} seconds` : 'now'}.</>];
        case 'late':
            return ['Still waiting', <>{MPESA} has not answered yet. If you entered your PIN, do not pay again: this page updates by itself when the payment arrives. If no prompt came, send it again.</>];
        case 'checking':
            return ['Do not pay again', <>We are checking your payment. This page updates by itself when it is confirmed. You can also close it: we will send your confirmation.</>];
        default:
            return ['Prompt Sent!', <>Check your phone and enter your {PIN}. This page updates by itself.</>];
    }
}

/** `onSend`: send a new prompt to the same number. `compact`: inside a list row, without the headline. */
export function PromptWait({ prompt, onSend, compact = false }: { prompt: Pick<Prompt, 'status' | 'wait' | 'edit' | 'error'>; onSend: () => void; compact?: boolean }) {
    const { status, wait, edit } = prompt;
    const [title, body] = words(status, wait);
    const size = compact ? { small: true } : { full: true };
    return (
        <>
            {compact ? <p role="status"><strong>{title}</strong><br />{body}</p> : (
                <div className="f27-wait" role="status">
                    <Eyebrow><WaitDot /> {status === 'checking' ? 'Checking your payment' : <>Waiting for {MPESA}</>}</Eyebrow>
                    <Headline size="card">{title}</Headline>
                    <p>{body}</p>
                </div>
            )}
            {status === 'busy' && (
                <TagButton variant="outline" {...size} disabled={wait > 0} onClick={onSend}>
                    {wait > 0 ? `Send a new prompt in ${wait}s` : 'Send a new prompt'}
                </TagButton>
            )}
            {status === 'late' && (
                <>
                    <TagButton variant="outline" {...size} onClick={onSend}>Send the prompt again</TagButton>
                    <LinkButton onClick={edit}>Use another number</LinkButton>
                </>
            )}
            {status === 'waiting' && <LinkButton onClick={edit}>Didn't receive the prompt? Send again</LinkButton>}
        </>
    );
}

/** Not an error: something to know before paying. */
const Note = ({ title, children }: { title: string; children: ReactNode }) => (
    <div className="r27-held" role="alert"><strong>{title}</strong><p>{children}</p></div>
);

export function PromptNote({ prompt: { status, error } }: { prompt: Pick<PromptState, 'status' | 'error'> }) {
    if (status === 'held') return <Note title="Please wait">{error}</Note>;
    if (status === 'unclear') return <Note title="No clear answer yet">If a prompt reaches your phone, complete it: this page updates by itself. If none comes, send it again.</Note>;
    return error ? <PayAlert>{error}</PayAlert> : null;
}
