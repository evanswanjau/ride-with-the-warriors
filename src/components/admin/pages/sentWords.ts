/** Words for the messages the site sends by itself. */
import type { SentMessage, SentStatus } from '../../../adminTypes';

const WORDS: Record<string, string> = {
    otp: 'Login code', bulk: 'Message from Communications', alert: 'Alert to the team', confirmation: 'Confirmation',
    'registration-paid': 'Entry paid', 'raffle-paid': 'Raffle tickets paid', 'donation-paid': 'Thank you for a donation', 'bike-hire-paid': 'Hire bike paid',
    'payment-reminder': 'Payment reminder', 'raffle-payment-reminder': 'Raffle payment reminder', cancelled: 'Entry cancelled',
    'contact-changed': 'Phone or email changed', 'pay-later': 'Link to pay later', 'team-invite': 'Team invite', 'team-share': 'Link to pay a share',
    'admin-invite': 'Admin invite', 'admin-reset': 'Password link', 'enquiry-ack': 'We got your message', 'enquiry-admin': 'New contact message',
};

/** "sms:payment-reminder" -> "Payment reminder" */
export function templateWords(template: string): string {
    const name = template.replace(/^(sms|email):/, '').replaceAll('_', '-').replace(/-periodic$/, '');
    const plain = name.replaceAll('-', ' ');
    return WORDS[name] ?? plain.charAt(0).toUpperCase() + plain.slice(1);
}

export const SENT_WORDS: Record<SentStatus, string> = { PENDING: 'On the way', SENDING: 'On the way', SENT: 'Sent', FAILED: 'Did not arrive', SUPPRESSED: 'Held back' };
/** The status whose look it shares. */
export const SENT_LOOK: Record<SentStatus, string> = { PENDING: 'PENDING', SENDING: 'PENDING', SENT: 'PAID', FAILED: 'FAILED', SUPPRESSED: 'CANCELLED' };

/** An old login code is of no use to anyone. */
export const canRetry = (m: Pick<SentMessage, 'status' | 'template'>): boolean => m.status === 'FAILED' && m.template !== 'otp';

const WEEK_MS = 7 * 86_400_000;
/** Failures that can still be put right: what "Try all again" takes. */
export const recentFailures = (rows: SentMessage[], now = Date.now()): number => rows.filter(m => canRetry(m) && now - Date.parse(m.createdAt) < WEEK_MS).length;
