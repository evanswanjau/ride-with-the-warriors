import { describe, expect, it, vi } from 'vitest';
// config.ts reads window.location when it is imported.
vi.hoisted(() => { Object.assign(globalThis, { window: { location: { origin: 'http://test' } } }); });

import { PublicApiError } from '../../publicApi/http';
import { clock, retryAfterOf, FAST_MS, FAST_POLLS, nextPollDelay, PROMPT_LIFE_MS, PROMPT_WAIT_S, sendPrompt, SLOW_MS, type PayCheck } from './promptFlow';

const refuse = (code: string, details?: Record<string, unknown>) => () => Promise.reject(new PublicApiError('No', 409, code, details));
const pending = (): Promise<PayCheck> => Promise.resolve({ state: 'pending' });

describe('nextPollDelay', () => {
    it('checks quickly for about 90 seconds, then slowly for the 30 minutes of the prompt, then stops', () => {
        expect(nextPollDelay(1, 0, 3000)).toBe(FAST_MS);
        expect(nextPollDelay(FAST_POLLS, 0, 92_000)).toBe(SLOW_MS);
        expect(nextPollDelay(FAST_POLLS + 50, 0, 20 * 60_000)).toBe(SLOW_MS);
        expect(nextPollDelay(FAST_POLLS + 150, 0, PROMPT_LIFE_MS)).toBeNull();
    });
});

describe('sendPrompt', () => {
    it('sends', async () => {
        const send = vi.fn().mockResolvedValue({ success: true });
        await expect(sendPrompt(send)).resolves.toEqual({ kind: 'sent' });
    });

    it('checks first on a re-send: an entry paid meanwhile gets no second prompt', async () => {
        const send = vi.fn().mockResolvedValue({});
        await expect(sendPrompt(send, () => Promise.resolve({ state: 'paid' }))).resolves.toEqual({ kind: 'paid' });
        expect(send).not.toHaveBeenCalled();
        await expect(sendPrompt(send, pending)).resolves.toEqual({ kind: 'sent' });
        expect(send).toHaveBeenCalledOnce();
    });

    it('reads the refusals', async () => {
        await expect(sendPrompt(refuse('ALREADY_PAID'))).resolves.toEqual({ kind: 'paid' });
        await expect(sendPrompt(refuse('PAYMENT_IN_PROGRESS'))).resolves.toEqual({ kind: 'busy', wait: PROMPT_WAIT_S });
        await expect(sendPrompt(refuse('RIDER_CAP_REACHED'))).resolves.toEqual({ kind: 'refused', code: 'RIDER_CAP_REACHED', message: 'No' });
    });

    it('PAYMENT_BEING_CHECKED is money being checked, not a refusal', async () => {
        await expect(sendPrompt(refuse('PAYMENT_BEING_CHECKED'))).resolves.toEqual({ kind: 'checking' });
    });

    it('a lost or broken answer leaves it open whether a prompt went out; a clear no from M-Pesa does not', async () => {
        const answer = (status: number, code: string) => sendPrompt(() => Promise.reject(new PublicApiError('No', status, code)));
        await expect(answer(0, 'NETWORK')).resolves.toEqual({ kind: 'unclear' });
        await expect(answer(500, 'INTERNAL')).resolves.toEqual({ kind: 'unclear' });
        await expect(answer(504, 'HTTP_504')).resolves.toEqual({ kind: 'unclear' });
        await expect(answer(502, 'PAYMENT_FAILED')).resolves.toMatchObject({ kind: 'refused' });
    });

    it('PLACES_HELD waits for the time the server gives, or a minute', async () => {
        await expect(sendPrompt(refuse('PLACES_HELD', { retryAfterSeconds: 94.2 }))).resolves.toEqual({ kind: 'held', wait: 95, message: 'No' });
        await expect(sendPrompt(refuse('PLACES_HELD'))).resolves.toEqual({ kind: 'held', wait: PROMPT_WAIT_S, message: 'No' });
    });
});

it('clock', () => {
    expect(clock(95)).toBe('1:35');
    expect(clock(5)).toBe('0:05');
});

it('retryAfterOf reads PLACES_HELD details, or waits a minute', () => {
    expect(retryAfterOf(new PublicApiError('Held', 409, 'PLACES_HELD', { retryAfterSeconds: 61.5 }))).toBe(62);
    expect(retryAfterOf(new PublicApiError('Held', 409, 'PLACES_HELD'))).toBe(PROMPT_WAIT_S);
    expect(retryAfterOf(new Error('x'))).toBe(PROMPT_WAIT_S);
});
