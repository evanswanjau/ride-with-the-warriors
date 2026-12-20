import { useState } from 'react';
import { API_BASE_URL } from '../../config';
import { authHeaders } from '../../auth/session';
import { Em, TagButton } from '../../kit';
import { mpesaPhone as toMpesaPhone, mpesaPhoneProblem } from '../../register/fields';
import { Frame27 } from '../../register/Frame27';
import { PayAlert, PayCard, PhoneField, Waiting } from '../../register/pay/parts';
import { LinkButton } from '../../register/ui';

interface RafflePaymentPageProps {
    ticketId: string;
    ticketIds: string[];
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    amount: number;
    onBack: () => void;
    onSuccess: () => void;
}

const RafflePaymentPage = ({ ticketId, ticketIds, firstName, lastName, amount, phoneNumber: prefilledPhone, onBack, onSuccess }: RafflePaymentPageProps) => {
    const [isProcessing, setIsProcessing] = useState(false);
    const [mpesaPhone, setMpesaPhone] = useState(prefilledPhone ? toMpesaPhone(prefilledPhone) : '');
    const [phoneError, setPhoneError] = useState(prefilledPhone ? mpesaPhoneProblem(prefilledPhone) : '');
    const [error, setError] = useState<string | null>(null);
    const [paymentStatus, setPaymentStatus] = useState<'initial' | 'pending' | 'error'>('initial');

    const startPolling = (id: string) => {
        let attempts = 0;
        const maxAttempts = 20;

        const poll = async () => {
            if (attempts >= maxAttempts) {
                setPaymentStatus('error');
                setError('Payment confirmation timed out. If you have paid, please contact support with your Raffle Code.');
                return;
            }
            try {
                const res = await fetch(`${API_BASE_URL}/raffle/${id}`, { headers: authHeaders() });
                if (res.ok) {
                    const data = await res.json();
                    const t = data.ticket;
                    if (t?.status === 'PAID' || t?.status === 'CONFIRMED') { onSuccess(); return; }
                    if (t?.paymentFailed === true) {
                        const reason = t?.failureReason || 'Payment was not completed.';
                        setPaymentStatus('error');
                        setError(`Payment failed: ${reason}. Please try again.`);
                        return;
                    }
                }
            } catch (err) { console.error('Polling error:', err); }
            attempts++;
            setTimeout(poll, 3000);
        };
        poll();
    };

    const handleConfirm = async () => {
        const problem = mpesaPhoneProblem(mpesaPhone);
        setPhoneError(problem);
        if (problem) { setError(null); return; }
        const formatted = toMpesaPhone(mpesaPhone);
        setIsProcessing(true);
        setError(null);
        try {
            const response = await fetch(`${API_BASE_URL}/raffle/pay/stk-push`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify({ ticketIds, phoneNumber: formatted }),
            });
            const data = await response.json();
            if (response.ok && data.success) {
                setPaymentStatus('pending');
                setIsProcessing(false);
                startPolling(ticketId);
            } else {
                setError(data.error?.message || data.message || 'STK Push failed. Please try again.');
                setIsProcessing(false);
            }
        } catch {
            setError('Connection error. Please try again.');
            setIsProcessing(false);
        }
    };

    const handleRetry = () => { setPaymentStatus('initial'); setError(null); };

    const isPending = paymentStatus === 'pending';
    const isError = paymentStatus === 'error';

    const name = `${firstName} ${lastName}`.trim();

    return (
        <Frame27
            eyebrow="Raffle"
            title={<>Complete <Em>Payment!</Em></>}
            lead={<p>{ticketIds.length} raffle ticket{ticketIds.length === 1 ? '' : 's'}{name ? ` for ${name}` : ''}</p>}
        >
            <PayCard amount={amount}>
                <p className="f27-id">{ticketIds.length > 1 ? 'Raffle codes:' : 'Raffle code:'} {ticketIds.join(', ')}</p>
                {isPending ? (
                    <>
                        <Waiting title="Prompt Sent!">
                            Check your phone and enter your <strong className="k-nowrap">M-Pesa PIN</strong>. Keep this page open.
                        </Waiting>
                        <LinkButton onClick={handleRetry}>Didn't receive prompt? Retry</LinkButton>
                    </>
                ) : (
                    <>
                        {error && <PayAlert>{error}</PayAlert>}
                        <PhoneField value={mpesaPhone} onChange={v => { setMpesaPhone(v); setPhoneError(''); }} error={phoneError} />
                        <TagButton full onClick={handleConfirm} waiting={isProcessing}>
                            {isProcessing ? 'Sending Prompt…' : isError ? 'Retry Send Prompt' : 'Send M-Pesa Prompt'}
                        </TagButton>
                    </>
                )}
                <LinkButton onClick={onBack}>Change Details</LinkButton>
            </PayCard>
        </Frame27>
    );
};

export default RafflePaymentPage;
