import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
// config.ts reads window.location when it is imported.
vi.hoisted(() => { Object.assign(globalThis, { window: { location: { origin: 'http://test' } } }); });

import type { RiderReport } from '../../publicApi';
import { PaymentReport, ReportForm } from './PaymentReport';
import type { PromptStatus } from './promptMachine';
import { mayReport, reportMistakes } from './reportRules';

const LINK = 'I paid, but got no confirmation';
const OPEN: RiderReport = { status: 'OPEN', reason: null, createdAt: '2026-12-28T09:00:00Z' };
const REJECTED: RiderReport = { ...OPEN, status: 'REJECTED', reason: 'That code is not on the statement.' };

const page = (status: PromptStatus, report: RiderReport | null = null, more: { compact?: boolean; always?: boolean; item?: null } = {}) =>
    renderToStaticMarkup(
        <PaymentReport prompt={{ status, report, reported: () => undefined }} item={{ registrationId: 'r1' }} {...more}><button>Pay</button></PaymentReport>,
    );

describe('the link', () => {
    it.each(['late', 'checking'] as const)('shows when the answer is overdue (%s)', status => {
        expect(page(status)).toContain(LINK);
    });

    it.each(['idle', 'sending', 'waiting', 'busy', 'held', 'unclear', 'failed'] as const)('does not show while %s', status => {
        expect(page(status)).not.toContain(LINK);
    });

    it('is always there in the account, but not while a prompt is fresh', () => {
        expect(page('idle', null, { always: true })).toContain(LINK);
        expect(mayReport({ status: 'waiting', report: null }, true)).toBe(false);
    });

    it('is not there before there is something to report', () => {
        expect(page('late', null, { item: null })).not.toContain(LINK);
    });
});

describe('after sending', () => {
    it.each([false, true])('says not to pay again, with no form and no way to pay (compact: %s)', compact => {
        const text = page('late', OPEN, { compact }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
        expect(text).toContain('We got your details. Do not pay again. We will confirm once we have checked.');
        expect(page('late', OPEN, { compact })).not.toContain('<button');
    });

    it('a rejected one shows its reason and can be sent again', () => {
        const html = page('idle', REJECTED);
        expect(html).toContain('That code is not on the statement.');
        expect(html).toContain('>Pay<');
        expect(html).toContain(LINK);
    });
});

describe('the form', () => {
    it('asks for the code, amount, phone and a note, and knows the phone', () => {
        const html = renderToStaticMarkup(<ReportForm item={{ registrationId: 'r1' }} phone="254712345678" onSent={() => undefined} onPaid={() => undefined} onBack={() => undefined} />);
        for (const label of ['M-Pesa code', 'Amount paid, KES', 'Phone that paid', 'Note (optional)']) expect(html).toContain(label);
        expect(html).toContain('value="254712345678"');
        expect(html).toContain('Send details');
    });

    it('takes a code as people copy it, and says what is wrong with each field', () => {
        expect(reportMistakes({ code: ' tls4 abc123 ', amount: '2,000', phone: '0712 345 678' })).toEqual({});
        expect(reportMistakes({ code: 'TLS4', amount: '0', phone: '12' })).toEqual({
            code: 'Enter the M-Pesa code, like TLS4ABC123.', amount: 'Enter whole shillings, like 2000.', phone: 'Enter a Kenyan phone number, e.g. 0712 345 678.',
        });
        expect(Object.keys(reportMistakes({ code: '', amount: '12.50', phone: '' }))).toEqual(['code', 'amount', 'phone']);
    });
});
