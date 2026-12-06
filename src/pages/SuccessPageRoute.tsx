import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import SuccessPage from '../components/registration/SuccessPage';
import { isPaid } from '../portal/format';
import { registrationsApi } from '../publicApi';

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
        return <p className="py-reg-id" role="alert" style={{ padding: '120px 20px', textAlign: 'center' }}>This entry could not be found. See <Link to="/account">My account</Link>.</p>;
    }
    if (status === null) return <div className="min-h-screen" role="status" aria-label="Loading" />;
    if (status === 'UNPAID') return <Navigate to={`/payment/${regId}`} replace />;
    if (!isPaid(status)) {
        return <p className="py-reg-id" role="status" style={{ padding: '120px 20px', textAlign: 'center' }}>This entry was cancelled. See <Link to="/account">My account</Link>.</p>;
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
