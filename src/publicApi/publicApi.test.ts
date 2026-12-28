import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// config.ts reads window.location when it is imported.
vi.hoisted(() => { Object.assign(globalThis, { window: { location: { origin: 'http://test' } } }); });

import { entriesApi, meApi, payLinksApi, PublicApiError, publicApi, registrationsApi, type PublicEvent } from '.';
import { stateOf } from './eventState';

const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const store = new Map<string, string>();
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('publicApi', () => {
    it('sends JSON and returns the body', async () => {
        fetchMock.mockResolvedValue(json(200, { notifyRegistered: true }));
        await expect(publicApi.feedback({ role: 'CYCLIST', rating: 5 })).resolves.toEqual({ notifyRegistered: true });
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toMatch(/\/feedback$/);
        expect(init.method).toBe('POST');
        expect(init.headers['Content-Type']).toBe('application/json');
        expect(JSON.parse(init.body)).toEqual({ role: 'CYCLIST', rating: 5 });
    });

    it('turns { error: { code, message } } into a PublicApiError', async () => {
        fetchMock.mockResolvedValue(json(403, { error: { code: 'REGISTRATION_CLOSED', message: 'Registration is closed' } }));
        const err = await publicApi.notify({ email: 'a@example.test' }).catch(e => e);
        expect(err).toBeInstanceOf(PublicApiError);
        expect(err).toMatchObject({ status: 403, code: 'REGISTRATION_CLOSED', message: 'Registration is closed' });
    });

    it("keeps an error's own details (PLACES_HELD retryAfterSeconds)", async () => {
        fetchMock.mockResolvedValue(json(409, { error: { code: 'PLACES_HELD', message: 'Held', details: { retryAfterSeconds: 95 } } }));
        await expect(registrationsApi.pay('r1', '254712345678')).rejects.toMatchObject({ code: 'PLACES_HELD', details: { retryAfterSeconds: 95 } });
    });

    it('sends a report of a payment, for one item', async () => {
        store.set('rwtwSession', 'tok');
        fetchMock.mockResolvedValue(json(201, { report: { status: 'OPEN', reason: null, createdAt: 'x' } }));
        await publicApi.reportPayment({ payToken: 'abc' }, { mpesaCode: 'TLS4ABC123', amountKes: 2000, phone: '0712345678' });
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toMatch(/\/payment-reports$/);
        expect(init.method).toBe('POST');
        expect(JSON.parse(init.body)).toEqual({ payToken: 'abc', mpesaCode: 'TLS4ABC123', amountKes: 2000, phone: '0712345678' });
    });

    it('leaves a team, removes unpaid tickets and pays for tickets and bikes with the session', async () => {
        store.set('rwtwSession', 'tok');
        fetchMock.mockImplementation(() => Promise.resolve(json(200, { removed: 3 })));
        await entriesApi.leave('grp/1');
        await expect(publicApi.raffle.removeUnpaid()).resolves.toEqual({ removed: 3 });
        await publicApi.raffle.pay({ ticketIds: ['a'], phoneNumber: '254712345678' });
        await meApi.payBikeHire('b1', '254712345678');
        await meApi.bikeHire('b1');
        const calls = fetchMock.mock.calls.map(([url, init]) => `${init.method} ${String(url).split('/api/v1').pop()}`);
        expect(calls).toEqual(['POST /entries/grp%2F1/leave', 'DELETE /raffle/unpaid', 'POST /raffle/pay/stk-push', 'POST /me/bike-hire/b1/pay', 'GET /me/bike-hire/b1']);
        for (const [, init] of fetchMock.mock.calls) expect(init.headers.Authorization).toBe('Bearer tok');
    });

    it('reads the older { error: "text" } shape', async () => {
        fetchMock.mockResolvedValue(json(400, { error: 'Email is required' }));
        await expect(publicApi.enquiry({ name: '', email: '', phone: '', subject: '', message: '' })).rejects.toMatchObject({ message: 'Email is required', code: 'HTTP_400' });
    });

    it('reports a network failure plainly', async () => {
        fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
        await expect(publicApi.gallery()).rejects.toMatchObject({ status: 0, code: 'NETWORK' });
    });

    it('attaches the rider session only where asked', async () => {
        store.set('rwtwSession', 'tok');
        fetchMock.mockResolvedValue(json(200, { donation: { status: 'PAID' } }));
        await publicApi.donations.status('d 1', 'dt');
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toMatch(/\/donations\/d%201$/);
        expect(init.headers).toEqual({ 'X-Donation-Token': 'dt', Authorization: 'Bearer tok' });

        fetchMock.mockResolvedValue(json(200, {}));
        await publicApi.notify({ email: 'a@example.test' });
        expect(fetchMock.mock.calls[1][1].headers.Authorization).toBeUndefined();
    });
});

describe('stateOf', () => {
    const event = (over: Partial<PublicEvent>) => ({ registrationState: 'upcoming', raffleState: 'upcoming', ...over }) as PublicEvent;

    it("uses the server's state, never the dates", () => {
        expect(stateOf(event({ registrationState: 'open' }), 'registration')).toBe('open');
        expect(stateOf(event({ raffleState: 'finished', raffleOpen: true }), 'raffle')).toBe('finished');
    });

    it('is closed when a server leaves the state out', () => {
        expect(stateOf({ registrationOpen: true } as PublicEvent, 'registration')).toBe('closed');
    });
});

describe('registration calls', () => {
    it('saves the draft with PUT and the session', async () => {
        store.set('rwtwSession', 'tok');
        fetchMock.mockResolvedValue(json(200, { draft: { id: 'e1' } }));
        await expect(entriesApi.saveHeader({ circuitId: 'blitz', type: 'team', teamName: 'Rift Riders' })).resolves.toEqual({ draft: { id: 'e1' } });
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toMatch(/\/entries\/draft$/);
        expect(init.method).toBe('PUT');
        expect(init.headers.Authorization).toBe('Bearer tok');
    });

    it('keeps the code of a refusal, so the screen can offer the waitlist', async () => {
        fetchMock.mockResolvedValue(json(409, { error: { code: 'RIDER_CAP_REACHED', message: 'The ride is full' } }));
        await expect(registrationsApi.pay('r1', '254712345678')).rejects.toMatchObject({ code: 'RIDER_CAP_REACHED', status: 409 });
    });

    it('opens a pay-later link without a session', async () => {
        store.set('rwtwSession', 'tok');
        fetchMock.mockResolvedValue(json(200, { entry: { status: 'UNPAID' } }));
        await payLinksApi.get('ab/c');
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toMatch(/\/pay\/ab%2Fc$/);
        expect(init.headers.Authorization).toBeUndefined();
    });
});
