import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// config.ts reads window.location when it is imported.
vi.hoisted(() => { Object.assign(globalThis, { window: { location: { origin: 'http://test' } } }); });

import { adminApi } from './adminApi';

const fetchMock = vi.fn();
const sent = () => {
    const [url, init] = fetchMock.mock.calls[0];
    return { path: String(url).split('/api/v1')[1], method: init.method, body: init.body && JSON.parse(init.body) };
};

beforeEach(() => {
    const empty = { getItem: () => null, setItem: () => undefined, removeItem: () => undefined };
    vi.stubGlobal('localStorage', empty);
    vi.stubGlobal('sessionStorage', empty);
    fetchMock.mockReset().mockResolvedValue(new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('a payment a rider told us about', () => {
    it('is approved with the code and amount of the statement', async () => {
        await adminApi.payments.approveReport('p/1', { mpesaCode: 'TLS4ABC123', amountKes: 2000 });
        expect(sent()).toEqual({ path: '/admin/payments/reports/p%2F1/approve', method: 'POST', body: { mpesaCode: 'TLS4ABC123', amountKes: 2000 } });
    });
    it('is rejected with a reason', async () => {
        await adminApi.payments.rejectReport('p1', 'Not on the statement');
        expect(sent()).toEqual({ path: '/admin/payments/reports/p1/reject', method: 'POST', body: { reason: 'Not on the statement' } });
    });
});

describe('money that came in outside a prompt', () => {
    it('sends an M-Pesa code to match', async () => {
        await adminApi.payments.match({ registrationId: 'r1' }, { mpesaCode: 'TLS4ABC123', amountKes: 2000, note: 'Showed the SMS' });
        expect(sent()).toEqual({ path: '/admin/payments/match', method: 'POST', body: { registrationId: 'r1', mpesaCode: 'TLS4ABC123', amountKes: 2000, note: 'Showed the SMS' } });
    });
    it('sends cash to record', async () => {
        await adminApi.payments.recordCash({ donationId: 'd1' }, { method: 'CASH', amountKes: 500, note: 'At the office' });
        expect(sent()).toEqual({ path: '/admin/payments/record', method: 'POST', body: { donationId: 'd1', method: 'CASH', amountKes: 500, note: 'At the office' } });
    });
});
