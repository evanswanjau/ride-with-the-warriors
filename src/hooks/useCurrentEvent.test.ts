import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { Object.assign(globalThis, { window: { location: { origin: 'http://test' } } }); });

import { gateView } from '../components/common/gateView';
import { loadFailedCopy, retryDelaySeconds } from '../pages/eventStateCopy';
import { getCurrentEvent, refreshCurrentEvent, resetCurrentEventForTests } from './useCurrentEvent';

const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const EVENT = {
    year: 2027, name: 'RWTW', date: '2099-05-09', location: 'Ulinzi',
    registrationOpen: true, registrationOpensAt: null, registrationClosesAt: null,
    raffleOpen: false, raffleOpensAt: null, raffleClosesAt: null,
    rafflePrice: 1000, bikeHirePrice: 1500, bikeStock: null, bikesLeft: null,
    registrationState: 'open', raffleState: 'closed', riderCap: null, feedbackOpen: false, circuits: [],
};

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
    resetCurrentEventForTests();
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('current event', () => {
    it('is closed, never open, before the server answers', () => {
        expect(getCurrentEvent()).toEqual({ status: 'loading', event: null, registration: 'closed', raffle: 'closed' });
    });

    it('takes the states from the server answer', async () => {
        fetchMock.mockResolvedValue(json(200, { event: { ...EVENT, raffleState: 'upcoming' } }));
        await refreshCurrentEvent();
        expect(getCurrentEvent()).toMatchObject({ status: 'ready', registration: 'open', raffle: 'upcoming', event: { year: 2027 } });
    });

    it('stays closed when the server cannot be reached', async () => {
        fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
        await refreshCurrentEvent();
        expect(getCurrentEvent()).toEqual({ status: 'error', event: null, registration: 'closed', raffle: 'closed' });
    });

    it('keeps the last good answer when a refetch fails', async () => {
        fetchMock.mockResolvedValueOnce(json(200, { event: EVENT })).mockResolvedValueOnce(json(500, {}));
        await refreshCurrentEvent();
        await refreshCurrentEvent();
        expect(getCurrentEvent()).toMatchObject({ status: 'ready', registration: 'open' });
    });

    it('shares one request between callers', async () => {
        fetchMock.mockResolvedValue(json(200, { event: EVENT }));
        await Promise.all([refreshCurrentEvent(), refreshCurrentEvent(), refreshCurrentEvent()]);
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('loads after a failed first try, when tried again', async () => {
        fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce(json(200, { event: EVENT }));
        await refreshCurrentEvent();
        expect(getCurrentEvent().status).toBe('error');
        await refreshCurrentEvent();
        expect(getCurrentEvent()).toMatchObject({ status: 'ready', registration: 'open' });
    });
});

describe('register and raffle gate', () => {
    it('says "could not load", not "closed", when the server never answered', async () => {
        fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
        await refreshCurrentEvent();
        expect(gateView(getCurrentEvent(), 'registration')).toBe('error');
        expect(gateView(getCurrentEvent(), 'raffle')).toBe('error');
        expect(loadFailedCopy('registration').lines).toEqual(['Could not load. Try again.']);
        expect(JSON.stringify(loadFailedCopy('raffle'))).not.toMatch(/closed/i);
    });

    it('shows the form when open and the state page otherwise', async () => {
        fetchMock.mockResolvedValue(json(200, { event: EVENT }));
        expect(gateView(getCurrentEvent(), 'registration')).toBe('loading');
        await refreshCurrentEvent();
        expect(gateView(getCurrentEvent(), 'registration')).toBe('open');
        expect(gateView(getCurrentEvent(), 'raffle')).toBe('closed');
    });

    it('tries again by itself, soon at first, then every 30 seconds', () => {
        expect([0, 1, 2, 3, 9].map(retryDelaySeconds)).toEqual([5, 10, 20, 30, 30]);
    });
});
