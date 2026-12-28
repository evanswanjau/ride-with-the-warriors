import { beforeEach, describe, expect, it, vi } from 'vitest';
// config.ts reads window.location when it is imported.
vi.hoisted(() => { Object.assign(globalThis, { window: { location: { origin: 'http://test' } } }); });

import { meApi, PublicApiError, publicApi } from '../../publicApi';
import { bikePayment, createDonationPayment, rafflePayment } from './itemPayments';

const donor = { amount: '500', name: 'Amina Wanjiru', email: 'amina@test.local' };
const PHONE = '254712345678';

beforeEach(() => { vi.restoreAllMocks(); });

describe('a donation', () => {
    function setUp() {
        let n = 0;
        const create = vi.spyOn(publicApi.donations, 'create').mockImplementation(() => { n += 1; return Promise.resolve({ donationId: `d${n}`, donationToken: `t${n}` }); });
        const pay = vi.spyOn(publicApi.donations, 'pay').mockResolvedValue({});
        const paid = new Set<string>();
        const status = vi.spyOn(publicApi.donations, 'status').mockImplementation(id => Promise.resolve({ donation: { status: paid.has(id) ? 'PAID' : 'PENDING' } }));
        return { create, pay, paid, status, donation: createDonationPayment() };
    }

    it('sent again is the same donation, so it cannot be paid twice', async () => {
        const t = setUp();
        await t.donation.send(donor, PHONE);
        await t.donation.send(donor, '254711111111');
        expect(t.create).toHaveBeenCalledOnce();
        expect(t.pay.mock.calls.map(([f]) => f.donationId)).toEqual(['d1', 'd1']);
    });

    it('with another amount is a new one, and the first is still noticed when it is paid', async () => {
        const t = setUp();
        await t.donation.send(donor, PHONE);
        await t.donation.send({ ...donor, amount: '900' }, PHONE);
        await expect(t.donation.check()).resolves.toEqual({ state: 'pending', report: null });
        t.paid.add('d1');
        await expect(t.donation.check()).resolves.toEqual({ state: 'paid' });
        expect(t.donation.paidAmount()).toBe(500);
    });

    it('says why the newest one failed', async () => {
        const t = setUp();
        await t.donation.send(donor, PHONE);
        t.status.mockResolvedValue({ donation: { status: 'FAILED', failureReason: 'Request cancelled by user' } });
        await expect(t.donation.check()).resolves.toEqual({ state: 'failed', reason: 'Request cancelled by user', report: null });
    });

    it('that could not be saved sent no prompt, so it is a plain refusal', async () => {
        const t = setUp();
        t.create.mockRejectedValue(new PublicApiError('Could not reach the server.', 0, 'NETWORK'));
        const error = await t.donation.send(donor, PHONE).catch((e: unknown) => e);
        expect(error).not.toBeInstanceOf(PublicApiError);
        expect(error).toMatchObject({ message: 'Could not reach the server.' });
        expect(t.pay).not.toHaveBeenCalled();
    });
});

describe('raffle tickets', () => {
    it('are paid for together, and followed by the first one', async () => {
        const pay = vi.spyOn(publicApi.raffle, 'pay').mockResolvedValue({});
        const ticket = vi.spyOn(publicApi.raffle, 'ticket').mockResolvedValue({ ticket: { status: 'UNPAID', paymentFailed: true, failureReason: 'Wrong PIN' } });
        const raffle = rafflePayment(['a', 'b']);
        await raffle.send(PHONE);
        expect(pay).toHaveBeenCalledWith({ ticketIds: ['a', 'b'], phoneNumber: PHONE });
        await expect(raffle.check()).resolves.toEqual({ state: 'failed', reason: 'Wrong PIN', report: null });
        ticket.mockResolvedValue({ ticket: { status: 'PAID' } });
        await expect(raffle.check()).resolves.toEqual({ state: 'paid' });
    });

    it('already paid are "not found" to the server: that is a payment, not an error', async () => {
        vi.spyOn(publicApi.raffle, 'pay').mockRejectedValue(new PublicApiError('Unpaid tickets not found', 404, 'NOT_FOUND'));
        const ticket = vi.spyOn(publicApi.raffle, 'ticket').mockResolvedValue({ ticket: { status: 'PAID' } });
        await expect(rafflePayment(['a']).send(PHONE)).rejects.toMatchObject({ code: 'ALREADY_PAID' });
        ticket.mockRejectedValue(new PublicApiError('Raffle ticket not found', 404, 'NOT_FOUND'));
        await expect(rafflePayment(['a']).send(PHONE)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    });
});

it('a hire bike is paid once the server says so', async () => {
    const pay = vi.spyOn(meApi, 'payBikeHire').mockResolvedValue({});
    const get = vi.spyOn(meApi, 'bikeHire').mockResolvedValue({ bikeHire: { id: 'b1', status: 'PENDING', amount: 1500 } });
    const bike = bikePayment('b1');
    await bike.send(PHONE);
    expect(pay).toHaveBeenCalledWith('b1', PHONE);
    await expect(bike.check()).resolves.toEqual({ state: 'pending', report: null });
    get.mockResolvedValue({ bikeHire: { id: 'b1', status: 'PAID', amount: 1500 } });
    await expect(bike.check()).resolves.toEqual({ state: 'paid' });
});

describe('"I paid, but got no confirmation"', () => {
    const report = { status: 'REJECTED' as const, reason: 'No such code on the statement.', createdAt: '2026-12-28T09:00:00Z' };

    it('is told with every check of an item that is not paid', async () => {
        vi.spyOn(publicApi.raffle, 'ticket').mockResolvedValue({ ticket: { status: 'UNPAID', paymentReport: report } });
        vi.spyOn(meApi, 'bikeHire').mockResolvedValue({ bikeHire: { id: 'b1', status: 'PENDING', amount: 1500, paymentReport: report } });
        await expect(rafflePayment(['a']).check()).resolves.toEqual({ state: 'pending', report });
        await expect(bikePayment('b1').check()).resolves.toEqual({ state: 'pending', report });
    });

    it('names the newest donation with its own token, and nothing before one is made', async () => {
        vi.spyOn(publicApi.donations, 'create').mockResolvedValue({ donationId: 'd1', donationToken: 't1' });
        vi.spyOn(publicApi.donations, 'pay').mockResolvedValue({});
        const status = vi.spyOn(publicApi.donations, 'status').mockResolvedValue({ donation: { status: 'PENDING', paymentReport: report } });
        const donation = createDonationPayment();
        expect(donation.item()).toBeNull();
        await donation.send(donor, PHONE);
        expect(donation.item()).toEqual({ donationId: 'd1', donationToken: 't1' });
        await expect(donation.check()).resolves.toEqual({ state: 'pending', report });
        status.mockRejectedValue(new Error('offline'));
        await expect(donation.check(), 'no answer says nothing about the report').resolves.toEqual({ state: 'pending' });
    });
});
