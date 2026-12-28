import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Card, TagLink } from '../kit';
import { isPaid } from '../portal/format';
import { registrationsApi } from '../publicApi';
import { Frame27 } from '../register/Frame27';
import SuccessPage from '../register/Success27';

const Note = ({ title, children }: { title: string; children: ReactNode }) => (
    <Frame27 eyebrow="Your entry" title={title}>
        <Card edge className="r27-card">{children}<TagLink to="/account" full>My account</TagLink></Card>
    </Frame27>
);

/** /success/<rider id>: "You're In!" only for a paid entry; an unpaid one goes to its payment page. */
const SuccessPageRoute = () => {
    const { regId = '' } = useParams();
    const navigate = useNavigate();
    const [status, setStatus] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let live = true;
        registrationsApi.get(regId)
            .then(r => { if (live) setStatus(r.registration.status); })
            .catch(() => { if (live) setFailed(true); });
        return () => { live = false; };
    }, [regId]);

    if (!regId) return <Navigate to="/" replace />;
    if (failed) {
        return <Note title="Not found"><p role="alert">This entry could not be found.</p></Note>;
    }
    if (status === null) return <div className="min-h-screen" role="status" aria-label="Loading" />;
    if (status === 'UNPAID') return <Navigate to={`/payment/${regId}`} replace />;
    if (!isPaid(status)) {
        return <Note title="Cancelled"><p role="status">This entry was cancelled.</p></Note>;
    }

    return (
        <SuccessPage
            registrationId={regId}
            onViewProfile={() => navigate('/account')}
            onDone={() => navigate('/')}
        />
    );
};

export default SuccessPageRoute;
