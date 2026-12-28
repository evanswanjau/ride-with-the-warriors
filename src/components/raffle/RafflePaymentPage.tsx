import { useEffect, useState } from 'react';
import { Em } from '../../kit';
import { Frame27 } from '../../register/Frame27';
import { rafflePayment } from '../../register/pay/itemPayments';
import { MpesaPrompt } from '../../register/pay/MpesaPrompt';
import { PayCard } from '../../register/pay/parts';
import type { RiderReport } from '../../publicApi';
import { LinkButton } from '../../register/ui';

interface RafflePaymentPageProps {
    ticketIds: string[];
    firstName: string;
    lastName: string;
    phoneNumber?: string;
    amount: number;
    onBack: () => void;
    onSuccess: () => void;
}

const RafflePaymentPage = ({ ticketIds, firstName, lastName, amount, phoneNumber, onBack, onSuccess }: RafflePaymentPageProps) => {
    const [payment] = useState(() => rafflePayment(ticketIds));
    // Undefined until the server says whether a payment for these tickets is being checked.
    const [report, setReport] = useState<RiderReport | null>();
    useEffect(() => {
        let live = true;
        payment.check()
            .then(c => { if (live) setReport(c.state === 'paid' ? null : c.report ?? null); })
            .catch(() => { if (live) setReport(null); });
        return () => { live = false; };
    }, [payment]);
    const name = `${firstName} ${lastName}`.trim();

    return (
        <Frame27
            eyebrow="Raffle"
            title={<>Complete <Em>Payment!</Em></>}
            lead={<p>{ticketIds.length} raffle ticket{ticketIds.length === 1 ? '' : 's'}{name ? ` for ${name}` : ''}</p>}
        >
            {report === undefined ? <PayCard amount={amount}><p role="status">Loading…</p></PayCard> : (
                <MpesaPrompt amount={amount} item={{ raffleTicketIds: ticketIds }} report={report} defaultPhone={phoneNumber} send={payment.send} check={payment.check} onPaid={onSuccess}>
                    <LinkButton onClick={onBack}>Change Details</LinkButton>
                </MpesaPrompt>
            )}
        </Frame27>
    );
};

export default RafflePaymentPage;
