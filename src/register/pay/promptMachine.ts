/**
 * One M-Pesa prompt from Send to paid, apart from the screen: what to show, when to check, and
 * when a new prompt may go. Every payment on the site uses it (usePrompt.ts): entries, raffle
 * tickets, donations and hire bikes.
 *
 * One prompt at a time: a second tap waits, and when the server says a prompt is already out
 * (PAYMENT_IN_PROGRESS) it counts down before offering a new one. A re-send first checks that
 * the item was not paid meanwhile. Only a clear "no" is a failure: a payment nobody has answered
 * for yet is 'late', one the organisers are looking at is 'checking', and a send whose own answer
 * got lost is 'unclear'. In all three it keeps checking. Checks stop when the page closes.
 *
 * `report` is the payer's own word that they paid (PaymentReport.tsx). While one is open the item
 * is checked as well, and an old prompt's failure is no news; once it is turned down, the form is back.
 */
import type { RiderReport } from '../../publicApi';
import { failText } from './failReason';
import { FAST_POLLS, nextPollDelay, sendPrompt, type PayCheck } from './promptFlow';

export type PromptStatus = 'idle' | 'sending' | 'waiting' | 'late' | 'busy' | 'checking' | 'unclear' | 'held' | 'failed';

export interface PromptState {
    status: PromptStatus;
    /** Seconds before a new prompt may be sent (one is already out, or the places are held). */
    wait: number;
    /** Why it failed or is held, in words for the payer. */
    error: string;
    report: RiderReport | null;
}

export interface PromptCalls {
    send: (phone: string) => Promise<unknown>;
    check: () => Promise<PayCheck>;
    onPaid: () => void;
    /** A refusal before any prompt was sent (e.g. RIDER_CAP_REACHED). */
    onRefused?: (code: string) => void;
    /** The item's report as the page loaded it. */
    report?: RiderReport | null;
}

/** A prompt is out or its money is being checked: show PromptWait, not the form. */
export const isOut = (status: PromptStatus) => status === 'waiting' || status === 'late' || status === 'busy' || status === 'checking';

export const NEW_PROMPT: PromptState = { status: 'idle', wait: 0, error: '', report: null };

export function createPrompt(first: PromptCalls, show: (state: PromptState) => void) {
    let calls = first;
    let state: PromptState = { ...NEW_PROMPT, report: first.report ?? null };
    /** False once the page has closed: a late reply then changes nothing and goes nowhere. */
    let alive = false;
    let sending = false;
    /** A prompt went out from this page, or may have: a re-send checks first. */
    let sent = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let countdown: ReturnType<typeof setInterval> | undefined;
    /** The current line of checks; an answer that belongs to an earlier one is dropped. */
    let line = 0;

    const set = (next: Partial<PromptState>) => { state = { ...state, ...next }; show(state); };
    /** What the server now says of the report. One that is no longer open gives the form back. */
    const hear = (report: RiderReport | null) => {
        const wasOpen = state.report?.status === 'OPEN';
        if (wasOpen && report?.status !== 'OPEN') set({ report, status: 'idle', error: '' });
        else if (report?.createdAt !== state.report?.createdAt || report?.status !== state.report?.status) set({ report });
    };
    const stopChecks = () => { line += 1; clearTimeout(timer); };

    /** `onlyPaid`: the item may still carry an older prompt's failure, so only a payment is news. */
    const watch = (onlyPaid = false) => {
        stopChecks();
        const mine = line;
        const since = Date.now();
        let polls = 0;
        const poll = async () => {
            polls += 1;
            const result = await calls.check().catch((): PayCheck => ({ state: 'pending' }));
            if (mine !== line) return;
            if (result.state === 'paid') { stopChecks(); calls.onPaid(); return; }
            if (result.report !== undefined) hear(result.report);
            if (result.state === 'failed' && !onlyPaid && state.report?.status !== 'OPEN') {
                stopChecks();
                set({ status: 'failed', error: failText(result.reason) });
                return;
            }
            // After the fast checks, offer a new prompt but keep checking slowly while the page is open.
            if (state.status === 'waiting' && polls >= FAST_POLLS) set({ status: 'late' });
            const delay = nextPollDelay(polls, since);
            if (delay !== null) timer = setTimeout(() => void poll(), delay);
        };
        timer = setTimeout(() => void poll(), 1000);
    };

    const countDown = (seconds: number) => {
        clearInterval(countdown);
        set({ wait: seconds });
        countdown = setInterval(() => {
            set({ wait: Math.max(0, state.wait - 1) });
            if (state.wait === 0) clearInterval(countdown);
        }, 1000);
    };

    const start = async (phone: string) => {
        if (sending || state.wait > 0) return;
        sending = true;
        stopChecks();
        set({ status: 'sending', error: '' });
        const before = sent;
        const outcome = await sendPrompt(() => calls.send(phone), before ? calls.check : undefined);
        sending = false;
        if (!alive) return;
        switch (outcome.kind) {
            case 'paid':
                calls.onPaid();
                return;
            case 'sent':
                sent = true;
                set({ status: 'waiting' });
                watch();
                return;
            case 'busy':
                sent = true;
                set({ status: 'busy' });
                countDown(outcome.wait);
                watch();
                return;
            case 'checking':
            case 'unclear':
                sent = true;
                set({ status: outcome.kind });
                watch(true);
                return;
            case 'held':
                set({ status: 'held', error: outcome.message });
                countDown(outcome.wait);
                break;
            case 'refused':
                set({ status: 'failed', error: outcome.message });
                if (outcome.code) calls.onRefused?.(outcome.code);
        }
        // No new prompt went out, but the one before may still be paid.
        if (before) watch(true);
    };

    return {
        start,
        /** The page's calls as of its last render. */
        use: (next: PromptCalls) => { calls = next; },
        /** Back to the form, e.g. to change the number. The prompt that is out is still checked. */
        edit: () => set({ status: 'idle', error: '' }),
        /** The payer sent a report, or the page wants the item checked again. */
        reported: (report: RiderReport | null) => { set({ report }); watch(true); },
        open: () => {
            alive = true;
            if (state.report?.status === 'OPEN') watch(true);
        },
        close: () => { alive = false; stopChecks(); clearInterval(countdown); },
    };
}
