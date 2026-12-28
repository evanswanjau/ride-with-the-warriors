import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
// config.ts reads window.location when it is imported.
vi.hoisted(() => { Object.assign(globalThis, { window: { location: { origin: 'http://test' } } }); });
vi.mock('../useAdminShell', () => ({ useAdminShell: () => ({ admin: { role: 'super_admin' }, year: 2027 }) }));

import type { PaymentReport } from '../../../adminTypes';
import ApproveReportWindow from './ApproveReportWindow';
import ReportedPayments from './ReportedPayments';
import { reportWarning, reportedFor, senderName } from './reportWords';

const report = (over: Partial<PaymentReport> = {}): PaymentReport => ({
    id: 'p1', createdAt: '2026-12-28T09:00:00Z', purpose: 'REGISTRATION', riderShare: false, registrationId: 'r1', mpesaCode: 'TLS4ABC123', amountKes: 3500,
    phone: '254712345678', note: 'Paid from my wife\'s phone', eventYear: 2027, dueKes: 3500, forName: 'Amina Wanjiru', teamName: null, count: 1,
    sentBy: { name: 'Amina Wanjiru', phone: '254712345678', email: null }, canApprove: true, codeOnPayment: null, ...over,
});
const list = (reports: PaymentReport[], error: string | null = null) => renderToStaticMarkup(
    <MemoryRouter><ReportedPayments list={{ data: { reports }, loading: false, error, reload: () => undefined, clearError: () => undefined }} state={{ back: { to: '/admin/payments', label: 'payments' } }} onDone={() => undefined} /></MemoryRouter>,
);
const approve = (r: PaymentReport) => renderToStaticMarkup(<ApproveReportWindow report={r} onClose={() => undefined} onDone={() => undefined} />);

describe('the list', () => {
    it('shows who, what for, what is due, the code, amount, phone and note, with both actions', () => {
        const html = list([report({ amountKes: 3000 })]);
        for (const text of ['Amina Wanjiru', 'Ride entry', 'KES 3,500 due', 'KES 3,000', 'TLS4ABC123', '254712345678', 'Paid from my wife', '>Approve<', '>Reject<']) expect(html).toContain(text);
    });
    it('is not there when nobody waits, and says so when it could not load', () => {
        expect(list([])).toBe('');
        expect(list([], 'Failed to load')).toContain('Failed to load');
    });
    it('a cancelled item can only be rejected', () => {
        const html = list([report({ canApprove: false, dueKes: null })]);
        expect(html).not.toContain('>Approve<');
        expect(html).toContain('cancelled or removed');
    });
    it('a code used before is flagged, with a link to that payment', () => {
        const html = list([report({ codeOnPayment: 'pay9' })]);
        expect(html).toContain('already on another payment');
        expect(html).toContain('/admin/payments?search=TLS4ABC123');
    });
});

describe('approving', () => {
    it('reminds the admin of the statement, and fills in the code and amount to correct', () => {
        const html = approve(report());
        expect(html).toContain('Check the code on the M-Pesa or DTB statement first.');
        expect(html).toContain('value="TLS4ABC123"');
        expect(html).toContain('value="3,500"');
    });
    it('says what an amount that does not fit does', () => {
        expect(approve(report({ amountKes: 3000 }))).toContain('KES 500 less than the KES 3,500 to be paid. It is saved and waits for a decision');
        expect(approve(report({ purpose: 'DONATION', amountKes: 3000 }))).toContain('It still becomes paid in full.');
    });
});

describe('the words', () => {
    it('names what it is for', () => {
        expect(reportedFor(report({ teamName: 'Rift Riders', count: 3 }))).toBe('Ride entry, Rift Riders, 3 riders');
        expect(reportedFor(report({ riderShare: true, teamName: 'Rift Riders', forName: 'Brian Otieno' }))).toBe('One rider of a team, Rift Riders, Brian Otieno');
        expect(reportedFor(report({ purpose: 'RAFFLE', count: 2 }))).toBe('2 raffle tickets');
        expect(reportedFor(report({ purpose: 'BIKE_HIRE', count: 0 }))).toBe('Hire bike');
    });
    it('a sender without an account, and a report with nothing wrong', () => {
        expect(senderName(report({ sentBy: { name: null, phone: null, email: null } }))).toBe('Someone with the payment link');
        expect(reportWarning(report())).toBeNull();
    });
});
