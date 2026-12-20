import { useState, useEffect } from 'react';
import { useNavigate, useParams, Navigate, useLocation } from 'react-router-dom';
import { Card, Em, Eyebrow, TagButton } from '../kit';
import { publicApi } from '../publicApi';
import { useEdition } from '../hooks/useEdition';
import { Finish27 } from '../register/Frame27';

const RaffleSuccessPage = () => {
    const { year } = useEdition();
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const ticketIds: string[] = location.state?.ticketIds || (id ? [id] : []);
    // Ticket numbers are assigned when the payment lands; look them up.
    const [numbers, setNumbers] = useState<string[]>([]);
    const idsKey = ticketIds.join(',');
    useEffect(() => {
        let cancelled = false;
        Promise.all(idsKey.split(',').filter(Boolean).map(tid =>
            publicApi.raffle.ticket(tid)
                .then(d => d.ticket?.ticketNumber ?? undefined)
                .catch(() => undefined),
        )).then(list => { if (!cancelled) setNumbers(list.filter((n): n is string => !!n)); });
        return () => { cancelled = true; };
    }, [idsKey]);

    if (!id) return <Navigate to="/" replace />;

    return (
        <Finish27
            eyebrow="Raffle entry confirmed"
            title={<>You're <Em>In!</Em></>}
            lead={<>Your ticket for <strong>Ride With The Warriors{year ? ` ${year}` : ''}</strong> is secured. Good luck!</>}
            aside={(
                <>
                    <Card edge>
                        <Eyebrow>{ticketIds.length > 1 ? 'Your Raffle Codes' : 'Your Raffle Code'}</Eyebrow>
                        <div className="r27-codes">{(numbers.length ? numbers : ['Assigning…']).map(n => <b key={n}>{n}</b>)}</div>
                        <p className="r27-text">Keep it: this is your entry number. It is also in your account.</p>
                    </Card>
                    <TagButton variant="gold" full onClick={() => navigate(`/raffle/profile/${id}`)}>View My Raffle Ticket</TagButton>
                    <TagButton variant="outline" full onClick={() => navigate('/')}>Back to Home</TagButton>
                </>
            )}
        />
    );
};

export default RaffleSuccessPage;
