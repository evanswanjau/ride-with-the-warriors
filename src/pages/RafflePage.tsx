import { useEffect, useState } from 'react';
import { useNavigate, useParams, Navigate, useLocation } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import RaffleDetailsForm, { type RaffleDetails } from '../components/raffle/RaffleDetailsForm';
import RaffleReview from '../components/raffle/RaffleReview';
import { API_BASE_URL } from '../config';
import { authHeaders } from '../auth/session';
import { useMyDetails, type MyDetails } from '../auth/useMyDetails';
import { getStoredReferralCode } from '../utils/referral';
import { useCurrentEvent } from '../hooks/useCurrentEvent';
import { RouteProgress } from '../kit';
import { isKenyanPhone, kes, PHONE_HINT } from '../register/fields';
import { Top27 } from '../register/Frame27';
import { StepFooter } from '../register/ui';

/** The buyer's own details; the rest of step 1 is the tickets and the terms. */
const DETAILS = ['firstName', 'lastName', 'email', 'phoneNumber', 'idNumber', 'gender'];

/** What is missing or wrong on step 1, by field; empty when the details are ready to review. */
function detailProblems(formData: RaffleDetails): Record<string, string> {
    const errs: Record<string, string> = {};
    if (!formData.firstName.trim()) errs['firstName'] = 'First name is required';
    if (!formData.lastName.trim()) errs['lastName'] = 'Last name is required';
    if (!formData.idNumber.trim()) errs['idNumber'] = 'National ID is required';
    if (!formData.acceptedTerms) errs['acceptedTerms'] = 'You must accept the terms and conditions';
    if (!formData.email.trim()) {
        errs['email'] = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        errs['email'] = 'Please enter a valid email address';
    }
    if (!formData.phoneNumber.trim()) errs['phoneNumber'] = 'Phone number is required';
    else if (!isKenyanPhone(formData.phoneNumber)) errs['phoneNumber'] = PHONE_HINT;
    if (!formData.gender) errs['gender'] = 'Choose one';
    const qty = parseInt(formData.quantity);
    if (isNaN(qty) || qty < 1) {
        errs['quantity'] = 'Must be at least 1 ticket';
    }
    return errs;
}

/** Waits for what the account already knows, so the form opens filled in. */
const RafflePage = () => {
    const me = useMyDetails();
    if (me) return <RaffleForm me={me} />;
    return (
        <Layout isFullWidth look27>
            <div className="k-root r27" style={{ minHeight: '100vh' }} role="status" aria-label="Loading">
                <div className="k-dark r27-top" style={{ minHeight: 260 }} />
            </div>
        </Layout>
    );
};

const RaffleForm = ({ me }: { me: MyDetails }) => {
    const { stepId } = useParams();
    const asked = parseInt(stepId || '1', 10);
    const navigate = useNavigate();

    const location = useLocation();
    // EventGate (App.tsx) shows this page only once the event has loaded.
    const price = useCurrentEvent().event?.rafflePrice ?? 0;

    // Check if a referral code was captured from the URL
    const storedRef = getStoredReferralCode();

    const [formData, setFormData] = useState({
        firstName: location.state?.firstName || me.firstName,
        lastName: location.state?.lastName || me.lastName,
        email: location.state?.email || me.email,
        phoneNumber: location.state?.phoneNumber || me.phoneNumber,
        idNumber: location.state?.idNumber || me.idNumber,
        gender: location.state?.gender || me.gender,
        quantity: location.state?.quantity || '1',
        acceptedTerms: location.state?.acceptedTerms || false,
        referralCode: location.state?.referralCode || storedRef || '',
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [unpaidEmail, setUnpaidEmail] = useState<string | null>(null);

    // The review needs complete details. Opened without them (a link, a refresh, the browser's
    // Forward button), the details step shows in its place with what is missing marked.
    const blocked = asked === 2 && Object.keys(detailProblems(formData)).length > 0;
    const step = blocked ? 1 : asked;
    const [wasBlocked, setWasBlocked] = useState(false);
    if (blocked !== wasBlocked) {
        setWasBlocked(blocked);
        if (blocked) setErrors(detailProblems(formData));
    }
    useEffect(() => { if (blocked) navigate('/raffle/step/1', { replace: true }); }, [blocked, navigate]);

    const handleNext = () => {
        const problems = detailProblems(formData);
        setErrors(problems);
        if (Object.keys(problems).length === 0) navigate('/raffle/step/2');
    };

    /** The step labels: Review opens only as Continue does. */
    const openStep = (n: number) => {
        if (n === 1) navigate('/raffle/step/1');
        else if (step === 1) handleNext();
    };

    const handleBack = () => {
        if (step > 1) navigate(`/raffle/step/${step - 1}`);
        else navigate('/');
    };

    const handleSubmit = async () => {
        setIsSubmitting(true);
        setSubmitError(null);
        try {
            const res = await fetch(`${API_BASE_URL}/raffle`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify({
                    firstName: formData.firstName.trim(),
                    lastName: formData.lastName.trim(),
                    email: formData.email.trim().toLowerCase(),
                    phoneNumber: formData.phoneNumber.trim() || null,
                    idNumber: formData.idNumber.trim(),
                    gender: formData.gender,
                    quantity: formData.quantity,
                    referralCode: formData.referralCode.trim() || null,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                if (data?.error?.code === 'UNPAID_TICKETS' && data?.error?.email) {
                    setUnpaidEmail(data.error.email);
                    setSubmitError(data.error.message);
                } else {
                    setUnpaidEmail(null);
                    setSubmitError(data?.error?.message || 'Something went wrong. Please try again.');
                }
                return;
            }
            setUnpaidEmail(null);
            navigate(`/raffle/payment/${data.ticketIds[0]}`, {
                state: {
                    ...formData,
                    ticketIds: data.ticketIds,
                    amount: data.amount
                }
            });
        } catch {
            setSubmitError('A network error occurred. Please check your connection and try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (step < 1 || step > 2) return <Navigate to="/raffle/step/1" replace />;

    const count = parseInt(formData.quantity) || 1;

    return (
        <Layout isFullWidth look27>
            <div className="k-root r27">
                <Top27
                    eyebrow={`Raffle · Step ${step} of 2`}
                    title={step === 1 ? 'Raffle Tickets' : 'Check Your Entry'}
                    lead={step === 1
                        ? "Raffle money supports soldiers' mental health."
                        : <>Check the details, then pay with <span className="k-nowrap">M-Pesa</span>.</>}
                >
                    <RouteProgress step={step === 1 ? 1 : 2} labels={['Details', 'Review']} onStep={openStep} />
                </Top27>
                <div className="r27-body">
                    <div className="r27-in">
                        {step === 1
                            ? <RaffleDetailsForm known={!DETAILS.some(k => k in detailProblems(formData))} data={formData} onChange={setFormData} errors={errors} price={price} hasStoredRef={!!storedRef} />
                            : <RaffleReview data={formData} price={price} error={submitError} unpaidEmail={unpaidEmail} />}
                    </div>
                </div>
                <StepFooter
                    summary={`${count} ${count === 1 ? 'ticket' : 'tickets'}`}
                    total={kes(count * price)}
                    onBack={step === 2 ? handleBack : undefined}
                    next={step === 1 ? handleNext : handleSubmit}
                    nextLabel={step === 1 ? 'Continue' : 'Confirm & pay'}
                    busy={isSubmitting}
                    busyLabel="Processing…"
                />
            </div>
        </Layout>
    );
};

export default RafflePage;
