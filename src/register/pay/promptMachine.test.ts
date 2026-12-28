import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// config.ts reads window.location when it is imported.
vi.hoisted(() => { Object.assign(globalThis, { window: { location: { origin: 'http://test' } } }); });

import { PublicApiError } from '../../publicApi/http';
import { FAST_MS, FAST_POLLS, PROMPT_LIFE_MS, SLOW_MS, type PayCheck } from './promptFlow';
import { createPrompt, NEW_PROMPT, type PromptState } from './promptMachine';

const PENDING: PayCheck = { state: 'pending' };
const refuse = (code: string, details?: Record<string, unknown>, status = 409) => new PublicApiError('Server says no', status, code, details);

/** A prompt with a server the test controls. `states` is what the screen was told, in order. */
function setUp(report: PromptState['report'] = null) {
    const send = vi.fn<(phone: string) => Promise<unknown>>().mockResolvedValue({});
    const check = vi.fn<() => Promise<PayCheck>>().mockResolvedValue(PENDING);
    const onPaid = vi.fn();
    const onRefused = vi.fn();
    let state: PromptState = { ...NEW_PROMPT, report };
    const prompt = createPrompt({ send, check, onPaid, onRefused, report }, s => { state = s; });
    prompt.open();
    return { send, check, onPaid, onRefused, prompt, state: () => state };
}
const FAST_PHASE = 1000 + FAST_MS * FAST_POLLS;

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('a prompt that is slow to be answered', () => {
    it('is still being waited for after the fast checks, never called failed, and a late payment counts', async () => {
        const t = setUp();
        await t.prompt.start('254712345678');
        expect(t.state().status).toBe('waiting');
        await vi.advanceTimersByTimeAsync(FAST_PHASE);
        expect(t.state()).toMatchObject({ status: 'late', error: '' });

        t.check.mockResolvedValue({ state: 'paid' });
        await vi.advanceTimersByTimeAsync(SLOW_MS);
        expect(t.onPaid).toHaveBeenCalledOnce();
        const checks = t.check.mock.calls.length;
        await vi.advanceTimersByTimeAsync(SLOW_MS * 4);
        expect(t.check).toHaveBeenCalledTimes(checks);
    });

    it('is checked for the life of the prompt, then no more', async () => {
        const t = setUp();
        await t.prompt.start('254712345678');
        await vi.advanceTimersByTimeAsync(PROMPT_LIFE_MS + SLOW_MS);
        const checks = t.check.mock.calls.length;
        await vi.advanceTimersByTimeAsync(PROMPT_LIFE_MS);
        expect(t.check).toHaveBeenCalledTimes(checks);
        expect(t.state().status).toBe('late');
    });

    it('a check that cannot reach the server changes nothing', async () => {
        const t = setUp();
        t.check.mockRejectedValue(new Error('offline'));
        await t.prompt.start('254712345678');
        await vi.advanceTimersByTimeAsync(10_000);
        expect(t.state().status).toBe('waiting');
    });
});

it('says why M-Pesa refused, and stops checking', async () => {
    const t = setUp();
    await t.prompt.start('254712345678');
    t.check.mockResolvedValue({ state: 'failed', reason: 'Request cancelled by user' });
    await vi.advanceTimersByTimeAsync(1000);
    expect(t.state()).toMatchObject({ status: 'failed', error: expect.stringContaining('cancelled on the phone') });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(t.check).toHaveBeenCalledOnce();
});

it('stops checking when the page closes, and a late answer goes nowhere', async () => {
    const t = setUp();
    await t.prompt.start('254712345678');
    let answer: (c: PayCheck) => void = () => undefined;
    t.check.mockReturnValue(new Promise(resolve => { answer = resolve; }));
    await vi.advanceTimersByTimeAsync(1000);
    t.prompt.close();
    answer({ state: 'paid' });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(t.check).toHaveBeenCalledOnce();
    expect(t.onPaid).not.toHaveBeenCalled();
});

describe('sending again', () => {
    it('checks first: paid meanwhile, so no second prompt', async () => {
        const t = setUp();
        await t.prompt.start('254712345678');
        t.prompt.edit();
        expect(t.state().status).toBe('idle');
        t.check.mockResolvedValue({ state: 'paid' });
        await t.prompt.start('254712345678');
        expect(t.send).toHaveBeenCalledOnce();
        expect(t.onPaid).toHaveBeenCalledOnce();
    });

    it('two quick taps send one prompt', async () => {
        const t = setUp();
        await Promise.all([t.prompt.start('254712345678'), t.prompt.start('254712345678')]);
        expect(t.send).toHaveBeenCalledOnce();
    });

    it('runs one line of checks, not two', async () => {
        const t = setUp();
        await t.prompt.start('254712345678');
        t.prompt.edit();
        await t.prompt.start('254712345678');
        t.check.mockClear();
        await vi.advanceTimersByTimeAsync(1000 + FAST_MS * 4);
        expect(t.check).toHaveBeenCalledTimes(5);
    });

    it('a refused re-send still notices the first payment', async () => {
        const t = setUp();
        await t.prompt.start('254712345678');
        t.prompt.edit();
        t.send.mockRejectedValue(refuse('RAFFLE_CLOSED'));
        await t.prompt.start('254712345678');
        expect(t.state()).toMatchObject({ status: 'failed', error: 'Server says no' });
        t.check.mockResolvedValue({ state: 'paid' });
        await vi.advanceTimersByTimeAsync(1000);
        expect(t.onPaid).toHaveBeenCalledOnce();
    });
});

describe('what the server says no to', () => {
    it('PAYMENT_IN_PROGRESS counts down the seconds it gives, then a new prompt may go', async () => {
        const t = setUp();
        t.send.mockRejectedValueOnce(refuse('PAYMENT_IN_PROGRESS', { retryAfterSeconds: 42 }));
        await t.prompt.start('254712345678');
        expect(t.state()).toMatchObject({ status: 'busy', wait: 42 });
        await t.prompt.start('254712345678');
        expect(t.send).toHaveBeenCalledOnce();
        await vi.advanceTimersByTimeAsync(2000);
        expect(t.state().wait).toBe(40);
        await vi.advanceTimersByTimeAsync(40_000);
        expect(t.state().wait).toBe(0);
        await t.prompt.start('254712345678');
        expect(t.send).toHaveBeenCalledTimes(2);
    });

    it('PAYMENT_BEING_CHECKED is not a failure: it waits for the payment to be confirmed', async () => {
        const t = setUp();
        t.send.mockRejectedValue(refuse('PAYMENT_BEING_CHECKED'));
        await t.prompt.start('254712345678');
        expect(t.state()).toMatchObject({ status: 'checking', error: '' });
        // An old failure on the item must not turn it into one.
        t.check.mockResolvedValue({ state: 'failed', reason: 'Request cancelled by user' });
        await vi.advanceTimersByTimeAsync(FAST_PHASE);
        expect(t.state().status).toBe('checking');
        t.check.mockResolvedValue({ state: 'paid' });
        await vi.advanceTimersByTimeAsync(SLOW_MS);
        expect(t.onPaid).toHaveBeenCalledOnce();
    });

    it('PLACES_HELD waits, and no prompt is out to check', async () => {
        const t = setUp();
        t.send.mockRejectedValue(refuse('PLACES_HELD', { retryAfterSeconds: 95 }));
        await t.prompt.start('254712345678');
        expect(t.state()).toMatchObject({ status: 'held', wait: 95, error: 'Server says no' });
        await vi.advanceTimersByTimeAsync(10_000);
        expect(t.check).not.toHaveBeenCalled();
    });

    it('any other refusal is told, with its code', async () => {
        const t = setUp();
        t.send.mockRejectedValue(refuse('RIDER_CAP_REACHED'));
        await t.prompt.start('254712345678');
        expect(t.state()).toMatchObject({ status: 'failed', error: 'Server says no' });
        expect(t.onRefused).toHaveBeenCalledWith('RIDER_CAP_REACHED');
    });

    it('a lost answer is not a failure: the prompt may be on the phone, so it is watched', async () => {
        const t = setUp();
        t.send.mockRejectedValue(refuse('NETWORK', undefined, 0));
        await t.prompt.start('254712345678');
        expect(t.state()).toMatchObject({ status: 'unclear', error: '' });
        t.check.mockResolvedValue({ state: 'paid' });
        await vi.advanceTimersByTimeAsync(1000);
        expect(t.onPaid).toHaveBeenCalledOnce();
    });
});

describe('the payer says they paid', () => {
    const open = { status: 'OPEN' as const, reason: null, createdAt: '2026-12-28T09:00:00Z' };
    const rejected = { ...open, status: 'REJECTED' as const, reason: 'No such code.' };

    it('the item is still checked, and an old failure is no news', async () => {
        const t = setUp();
        await t.prompt.start('254712345678');
        await vi.advanceTimersByTimeAsync(FAST_PHASE);
        t.prompt.reported(open);
        t.check.mockResolvedValue({ state: 'failed', reason: 'Request cancelled by user', report: open });
        await vi.advanceTimersByTimeAsync(10_000);
        expect(t.state()).toMatchObject({ status: 'late', error: '', report: open });
        t.check.mockResolvedValue({ state: 'paid' });
        await vi.advanceTimersByTimeAsync(FAST_MS);
        expect(t.onPaid).toHaveBeenCalledOnce();
    });

    it('a report turned down gives the form back, with the reason', async () => {
        const t = setUp();
        await t.prompt.start('254712345678');
        await vi.advanceTimersByTimeAsync(FAST_PHASE);
        t.prompt.reported(open);
        t.check.mockResolvedValue({ state: 'pending', report: rejected });
        await vi.advanceTimersByTimeAsync(1000);
        expect(t.state()).toMatchObject({ status: 'idle', report: rejected });
    });

    it('a page opened on an open report checks it by itself', async () => {
        const t = setUp(open);
        expect(t.state().report).toEqual(open);
        t.check.mockResolvedValue({ state: 'paid' });
        await vi.advanceTimersByTimeAsync(1000);
        expect(t.onPaid).toHaveBeenCalledOnce();
        expect(t.send).not.toHaveBeenCalled();
    });

    it('one sent from elsewhere shows after the server refuses a prompt for it', async () => {
        const t = setUp();
        t.send.mockRejectedValue(refuse('PAYMENT_BEING_CHECKED'));
        t.check.mockResolvedValue({ state: 'pending', report: open });
        await t.prompt.start('254712345678');
        await vi.advanceTimersByTimeAsync(1000);
        expect(t.state()).toMatchObject({ status: 'checking', report: open });
    });
});
