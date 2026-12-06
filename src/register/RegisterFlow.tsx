/**
 * The registration flow inside the "open" page of the gate (App.tsx: EventGate + RequireAuth,
 * so the rider has logged in with a code first):
 *
 *   circuit → type (when the circuit takes more than one) → riders → review → /payment/<rider>
 *
 * Every step saves to the server draft, and the step is in the address, so a refresh lands
 * on the same step with the same details.
 */
import { useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import ProgressBar from '../components/layout/ProgressBar';
import { entriesApi } from '../publicApi';
import CircuitStep from './CircuitStep';
import CivilianSwitch from './CivilianSwitch';
import { DraftProvider, useDraft } from './DraftContext';
import ReviewStep from './ReviewStep';
import RidersStep from './riders/RidersStep';
import TypeStep from './TypeStep';

const STEPS = ['circuit', 'type', 'riders', 'review'] as const;
const TITLES = ['CHOOSE YOUR CIRCUIT', 'REGISTRATION TYPE', 'WHO IS RIDING', 'REVIEW REGISTRATION'];

const Loading = () => <div className="min-h-screen" role="status" aria-label="Loading" />;

/** Note shown on the riders step after starting from last year's entry. */
export interface CopyNote { invited: number; skipped: { firstName: string; lastName: string; reason: string }[] }

/**
 * /register: picks up the saved draft, or starts one from an earlier entry (?from=<entry>, the
 * "Register for 2027" button in the account), then opens the step to carry on from.
 */
function Start() {
    const { draft, loading, save, base } = useDraft();
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const from = params.get('from');
    const started = useRef(false);
    const [ready, setReady] = useState(!from);

    useEffect(() => {
        if (loading || !from || started.current) return;
        started.current = true;
        void save(() => entriesApi.copyFrom(from)).then(reply => {
            if (reply) navigate(`${base}/riders`, { replace: true, state: { copied: { invited: reply.invited, skipped: reply.skipped } satisfies CopyNote } });
            else setReady(true);
        });
    }, [loading, from, save, base, navigate]);

    if (loading || !ready) return <Loading />;
    return <Navigate to={draft ? `${base}/riders` : `${base}/circuit`} replace />;
}

function Steps() {
    const { loading, draft, base } = useDraft();
    const { pathname, search } = useLocation();
    const navigate = useNavigate();
    const step = STEPS.findIndex(s => pathname.endsWith(`/${s}`));
    const needsDraft = (el: React.ReactElement) => (loading ? <Loading /> : draft ? el : <Navigate to={`${base}/circuit`} replace />);

    return (
        <Layout maxWidth="max-w-5xl">
            {step >= 0 && (
                <ProgressBar
                    currentStep={step + 1}
                    stepTitle={TITLES[step]}
                    labels={['CIRCUIT', 'TYPE', 'RIDERS', 'REVIEW']}
                    onStepClick={n => { if (n <= 1 || draft) navigate(`${base}/${STEPS[n - 1]}`); }}
                />
            )}
            {step >= 0 && <CivilianSwitch />}
            <Routes>
                <Route index element={<Start />} />
                <Route path="circuit" element={loading ? <Loading /> : <CircuitStep />} />
                <Route path="type" element={loading ? <Loading /> : <TypeStep />} />
                <Route path="riders" element={needsDraft(<RidersStep />)} />
                <Route path="review" element={needsDraft(<ReviewStep />)} />
                {/* Old 2026 step links (/register/step/3) start again from the saved draft. */}
                <Route path="*" element={<Navigate to={{ pathname: base, search }} replace />} />
            </Routes>
        </Layout>
    );
}

const RegisterFlow = ({ military = false }: { military?: boolean }) => (
    <DraftProvider military={military}>
        <Steps />
    </DraftProvider>
);

export default RegisterFlow;
