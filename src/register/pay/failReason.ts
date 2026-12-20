/**
 * Why M-Pesa did not take the payment, in words a rider can act on. The gateway's own text
 * ("The initiator information is invalid.") means little to them; text we do not know is shown as sent.
 */
export function failText(reason?: string | null): string {
    const raw = (reason ?? '').trim().replace(/[.\s]+$/, '');
    if (!raw) return 'The payment was not completed. Try again.';
    if (/cancel/i.test(raw)) return 'The payment was cancelled on the phone. Try again when you are ready.';
    if (/initiator information|wrong pin|invalid pin|wrong credentials/i.test(raw)) return 'The M-Pesa PIN was wrong. Try again.';
    if (/insufficient|balance/i.test(raw)) return 'There is not enough money in that M-Pesa account. Top up, or pay from another number.';
    if (/cannot be reached|unreachable|timeout|timed out|expired/i.test(raw)) return 'The prompt was not answered in time. Check that the phone is on, then try again.';
    return `${raw}. Try again.`;
}
