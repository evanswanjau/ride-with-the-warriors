import { useState } from 'react';
import { useNavigate, useParams, useLocation, Navigate } from 'react-router-dom';
import RafflePaymentPage from '../components/raffle/RafflePaymentPage';
import { useAuth } from '../context/AuthContext';
import { refreshCurrentEvent, useCurrentEvent } from '../hooks/useCurrentEvent';
import { Card, Em, ErrorNote, TagButton } from '../kit';
import { Frame27 } from '../register/Frame27';

interface RafflePaymentState {
    ticketIds?: string[];
    firstName?: string;
    lastName?: string;
    email?: string;
    phoneNumber?: string;
    amount?: number;
}

/** Shown in place of the payment form until the ticket price is known: nobody pays a guessed amount. */
const PriceNeeded = ({ loading }: { loading: boolean }) => {
    const [retrying, setRetrying] = useState(false);
    const retry = () => {
        setRetrying(true);
        void refreshCurrentEvent().finally(() => setRetrying(false));
    };
    return (
        <Frame27 eyebrow="Raffle" title={<>Complete <Em>Payment!</Em></>}>
            <Card edge>
                {loading ? <p role="status">Loading the ticket price…</p> : (
                    <div className="r27-stack">
                        <ErrorNote message="We could not load the ticket price. Check your connection and try again." />
                        <TagButton full onClick={retry} waiting={retrying}>{retrying ? 'Trying again…' : 'Try again'}</TagButton>
                    </div>
                )}
            </Card>
        </Frame27>
    );
};

const RafflePaymentPageRoute = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { status, event } = useCurrentEvent();
    const { account } = useAuth();

    if (!id) return <Navigate to="/raffle/step/1" replace />;

    const queryParams = new URLSearchParams(location.search);
    const queryIds = queryParams.get('ids');
    
    const state = (location.state as RafflePaymentState | null) || {};
    
    // Determine ticket IDs: Priority 1: Query Params (for bulk), Priority 2: State, Priority 3: URL ID
    let ticketIdsToUse: string[] = [];
    if (id === 'bulk' && queryIds) {
        ticketIdsToUse = queryIds.split(',').filter(i => !!i);
    } else if (state.ticketIds && state.ticketIds.length > 0) {
        ticketIdsToUse = state.ticketIds;
    } else {
        ticketIdsToUse = [id];
    }

    const { firstName = '', lastName = '', email = '', phoneNumber = '', amount } = state;
    
    // Amount: Priority 1: the order's own, from the server, Priority 2: the event's ticket price
    const amountDue = amount || ticketIdsToUse.length * (event?.rafflePrice ?? 0);
    if (!amountDue) return <PriceNeeded loading={status === 'loading'} />;

    return (
        <RafflePaymentPage
            ticketId={id === 'bulk' ? ticketIdsToUse[0] : id}
            ticketIds={ticketIdsToUse}
            firstName={firstName}
            lastName={lastName}
            email={email}
            phoneNumber={phoneNumber || account?.phone || ''}
            amount={amountDue}
            onBack={() => navigate('/raffle/step/1', { state: location.state })}
            onSuccess={() => navigate(`/raffle/success/${id === 'bulk' ? ticketIdsToUse[0] : id}`, { state: { ticketIds: ticketIdsToUse } })}
        />
    );
};

export default RafflePaymentPageRoute;
