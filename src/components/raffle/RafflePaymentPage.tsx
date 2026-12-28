import { useState } from 'react';
import { Em } from '../../kit';
import { Frame27 } from '../../register/Frame27';
import { rafflePayment } from '../../register/pay/itemPayments';
import { MpesaPrompt } from '../../register/pay/MpesaPrompt';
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
    const name = `${firstName} ${lastName}`.trim();

    return (
        <Frame27
            eyebrow="Raffle"
            title={<>Complete <Em>Payment!</Em></>}
            lead={<p>{ticketIds.length} raffle ticket{ticketIds.length === 1 ? '' : 's'}{name ? ` for ${name}` : ''}</p>}
        >
            <MpesaPrompt amount={amount} defaultPhone={phoneNumber} send={payment.send} check={payment.check} onPaid={onSuccess}>
                <LinkButton onClick={onBack}>Change Details</LinkButton>
            </MpesaPrompt>
        </Frame27>
    );
};

export default RafflePaymentPage;
