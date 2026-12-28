/**
 * The M-Pesa prompt's rules, apart from the screen: when to check the payment again, and what a
 * send turned into. promptMachine.ts runs them.
 */
import { PublicApiError, type RiderReport } from '../../publicApi';

/** `report`: the payer's own "I paid, but got no confirmation", when the answer tells of it. */
export type PayCheck = { state: 'paid' } | ({ state: 'failed'; reason: string } | { state: 'pending' }) & { report?: RiderReport | null };

/** Checks every 3 seconds for about a minute and a half (an M-Pesa prompt expires after about a minute)... */
export const FAST_MS = 3000;
export const FAST_POLLS = 30;
/** ...then every 15 seconds for the life of the prompt: the server holds the places for 30 minutes. */
export const SLOW_MS = 15_000;
export const PROMPT_LIFE_MS = 30 * 60_000;
/** How long to wait before offering a new prompt when one is already out. */
export const PROMPT_WAIT_S = 60;

/** Milliseconds before the next check after `polls` checks of a prompt sent at `sentAt`; null: stop. */
export function nextPollDelay(polls: number, sentAt: number, now = Date.now()): number | null {
    if (now - sentAt >= PROMPT_LIFE_MS) return null;
    return polls < FAST_POLLS ? FAST_MS : SLOW_MS;
}

export type SendOutcome =
    | { kind: 'sent' }
    | { kind: 'paid' }
    /** A prompt is already out (PAYMENT_IN_PROGRESS): wait, then offer a new one. */
    | { kind: 'busy'; wait: number }
    /** The places left are held by other riders' prompts (PLACES_HELD): try again after `wait` seconds. */
    | { kind: 'held'; wait: number; message: string }
    /** Money came in and waits for the organisers (PAYMENT_BEING_CHECKED): nobody should pay again. */
    | { kind: 'checking' }
    /** No clear answer (no connection, a server error): the prompt may be on the phone all the same. */
    | { kind: 'unclear' }
    | { kind: 'refused'; code: string; message: string };

/**
 * Sends a prompt. When one was sent before (`checkFirst`), checks once that the entry was not
 * paid meanwhile, so a re-send never prompts for an entry that is already paid.
 */
export async function sendPrompt(send: () => Promise<unknown>, checkFirst?: () => Promise<PayCheck>): Promise<SendOutcome> {
    if (checkFirst) {
        const before = await checkFirst().catch((): PayCheck => ({ state: 'pending' }));
        if (before.state === 'paid') return { kind: 'paid' };
    }
    try {
        await send();
        return { kind: 'sent' };
    } catch (e) {
        const code = e instanceof PublicApiError ? e.code : '';
        const message = e instanceof Error ? e.message : 'The prompt could not be sent. Try again.';
        if (code === 'ALREADY_PAID') return { kind: 'paid' };
        if (code === 'PAYMENT_IN_PROGRESS') return { kind: 'busy', wait: retryAfterOf(e) };
        if (code === 'PAYMENT_BEING_CHECKED') return { kind: 'checking' };
        if (code === 'PLACES_HELD') return { kind: 'held', wait: retryAfterOf(e), message };
        // PAYMENT_FAILED is M-Pesa's own clear no, sent as a 500 or 502.
        if (e instanceof PublicApiError && (e.status === 0 || e.status >= 500) && code !== 'PAYMENT_FAILED') return { kind: 'unclear' };
        return { kind: 'refused', code, message };
    }
}

/** Seconds to wait after a PAYMENT_IN_PROGRESS or PLACES_HELD refusal: the server's retryAfterSeconds, or a minute. */
export function retryAfterOf(e: unknown): number {
    const after = e instanceof PublicApiError ? Number(e.details?.retryAfterSeconds) : NaN;
    return Number.isFinite(after) && after > 0 ? Math.ceil(after) : PROMPT_WAIT_S;
}

/** 95 → "1:35". */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
