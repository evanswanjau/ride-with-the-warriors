import type { AdminPayment, PaidFor } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import ConfirmWindow from '../ui/ConfirmWindow';
import type { Fact } from '../ui/Facts';
import { cap, kes } from '../ui/format';

export const THING: Record<PaidFor, string> = { registration: 'entry', raffle: 'raffle order', donation: 'donation', bike: 'bike hire' };

/** What was asked for beside what came in. */
function mismatchFacts({ mismatch: m, amount, mpesaReceiptNumber }: AdminPayment): Fact[] {
    const receipt = m?.receipt ?? mpesaReceiptNumber;
    return [
        ...(m?.received.amount !== undefined ? [['Expected', kes(Number(m.expected.amount))], ['Received', kes(Number(m.received.amount))]] as Fact[] : [['Amount', kes(amount)]] as Fact[]),
        ...(m?.received.phone !== undefined ? [['Asked on', m.expected.phone], ['Paid from', m.received.phone]] as Fact[] : []),
        ...(receipt ? [['M-Pesa code', receipt]] as Fact[] : []),
    ];
}

interface Props {
    payment: AdminPayment;
    action: 'accept' | 'reject';
    onClose: () => void;
    onDone: (message: string) => void;
}

/** Accepts or rejects a payment that does not match, with expected and received side by side. */
export default function ResolvePaymentWindow({ payment, action, onClose, onDone }: Props) {
    const accept = action === 'accept';
    const thing = payment.paidFor ? THING[payment.paidFor] : 'item';
    return (
        <ConfirmWindow
            title={accept ? 'Accept this payment?' : 'Reject this payment?'}
            body={accept ? `The ${thing} becomes paid in full and the usual confirmation is sent.` : `The ${thing} stays unpaid. Rejecting does not send the money back.`}
            facts={mismatchFacts(payment)}
            names={[{ name: payment.payer ? cap(payment.payer.name) : payment.phone ?? 'Unknown', note: payment.teamName ?? undefined }]}
            reason={!accept}
            danger={!accept}
            confirmLabel={accept ? 'Accept payment' : 'Reject payment'}
            keepLabel="Decide later"
            onConfirm={note => adminApi.payments.resolve(payment.id, action, note || undefined)}
            onDone={() => onDone(accept ? 'Payment accepted.' : 'Payment rejected.')}
            onClose={onClose}
        />
    );
}
