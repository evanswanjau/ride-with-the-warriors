import { describe, expect, it } from 'vitest';
import type { SentMessage } from '../../../adminTypes';
import { canRetry, recentFailures, templateWords } from './sentWords';

const failed = (createdAt: string, template = 'sms:payment-reminder') => ({ createdAt, template, status: 'FAILED' }) as SentMessage;

describe('templateWords', () => {
    it('uses plain words, by SMS or email', () => {
        expect(templateWords('sms:payment-reminder')).toBe('Payment reminder');
        expect(templateWords('email:payment_reminder_periodic')).toBe('Payment reminder');
        expect(templateWords('otp')).toBe('Login code');
    });
    it('makes a name it does not know readable', () => expect(templateWords('email:road_closed-notice')).toBe('Road closed notice'));
});

describe('canRetry', () => {
    it('is only for messages that failed, and never for a login code', () => {
        expect(canRetry({ status: 'FAILED', template: 'sms:payment-reminder' })).toBe(true);
        expect(canRetry({ status: 'FAILED', template: 'otp' })).toBe(false);
        expect(canRetry({ status: 'SENT', template: 'sms:payment-reminder' })).toBe(false);
    });
});

describe('recentFailures', () => {
    it('counts the last week, without login codes', () => {
        const now = Date.parse('2027-01-10T10:00:00Z');
        expect(recentFailures([failed('2027-01-09T10:00:00Z'), failed('2027-01-09T10:00:00Z', 'otp'), failed('2026-12-20T10:00:00Z')], now)).toBe(1);
    });
});
