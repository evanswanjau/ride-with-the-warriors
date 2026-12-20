import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PAGES27 } from '../data/highlights';
import { Card, Em, ErrorNote, Headline, TagButton } from '../kit';
import PageHero from './page27/PageHero';
import './forms27.css';

type Step = 'identify' | 'name' | 'code';
const RESEND_SECONDS = 30;

/** Only allow redirects back into this site. */
function safeNext(next: string | null): string {
    return next && next.startsWith('/') && !next.startsWith('//') ? next : '/account';
}

const LoginPage = () => {
    const { account, signIn, apiFetch } = useAuth();
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const next = safeNext(params.get('next'));

    const [step, setStep] = useState<Step>('identify');
    const [identifier, setIdentifier] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [code, setCode] = useState('');
    const [sentTo, setSentTo] = useState('');
    const [isNew, setIsNew] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [resendIn, setResendIn] = useState(0);
    const [devCode, setDevCode] = useState('');

    useEffect(() => {
        if (resendIn <= 0) return;
        const t = setTimeout(() => setResendIn(s => s - 1), 1000);
        return () => clearTimeout(t);
    }, [resendIn]);

    if (account) return <Navigate to={next} replace />;

    const start = async (withName: boolean) => {
        setBusy(true);
        setError('');
        try {
            const res = await apiFetch('/auth/start', {
                method: 'POST',
                body: JSON.stringify({
                    identifier: identifier.trim(),
                    ...(withName ? { firstName: firstName.trim(), lastName: lastName.trim() } : {}),
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error?.message || 'Something went wrong. Please try again.');
            if (data.needsName) {
                setStep('name');
                return;
            }
            setIsNew(!!data.isNewAccount);
            setSentTo(data.sentTo || identifier.trim());
            setDevCode(data.devCode || '');
            setCode('');
            setStep('code');
            setResendIn(RESEND_SECONDS);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
        } finally {
            setBusy(false);
        }
    };

    const verify = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
            const res = await apiFetch('/auth/verify', {
                method: 'POST',
                body: JSON.stringify({ identifier: identifier.trim(), code: code.trim() }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error?.message || 'That code is not correct.');
            signIn(data.token, data.account);
            navigate(next, { replace: true });
        } catch (err) {
            setError(err instanceof Error ? err.message : 'That code is not correct.');
        } finally {
            setBusy(false);
        }
    };

    const isEmail = identifier.includes('@');

    const card = (
        <Card edge className="f27-login">
            {step === 'identify' && (
                <>
                    <Headline size="card">Log in or sign up</Headline>
                    <p>We'll send you a one-time code. No password needed.</p>
                    <form onSubmit={e => { e.preventDefault(); start(false); }}>
                        <div className="k-field">
                            <label htmlFor="identifier">Email or phone number</label>
                            <input
                                id="identifier"
                                className="k-input"
                                autoComplete="username"
                                inputMode={isEmail ? 'email' : 'text'}
                                placeholder="e.g. 0712 345 678"
                                value={identifier}
                                onChange={e => setIdentifier(e.target.value)}
                                required
                            />
                            <small>Use the one you registered with, if you have ridden before.</small>
                        </div>
                        <ErrorNote message={error} />
                        <TagButton type="submit" full waiting={busy}>{busy ? 'Checking…' : 'Continue'}</TagButton>
                    </form>
                </>
            )}

            {step === 'name' && (
                <>
                    <Headline size="card">Create your account</Headline>
                    <p>We don't have an account for <strong>{identifier.trim()}</strong> yet. Tell us your name.</p>
                    <form onSubmit={e => { e.preventDefault(); start(true); }}>
                        <div className="f27-grid">
                            <div className="k-field">
                                <label htmlFor="firstName">First name</label>
                                <input id="firstName" className="k-input" autoComplete="given-name" value={firstName} onChange={e => setFirstName(e.target.value)} required />
                            </div>
                            <div className="k-field">
                                <label htmlFor="lastName">Last name</label>
                                <input id="lastName" className="k-input" autoComplete="family-name" value={lastName} onChange={e => setLastName(e.target.value)} required />
                            </div>
                        </div>
                        <ErrorNote message={error} />
                        <TagButton type="submit" full waiting={busy}>{busy ? 'Sending code…' : 'Send code'}</TagButton>
                        <button type="button" className="k-link f27-link" onClick={() => { setStep('identify'); setError(''); }}>
                            Use a different email or phone
                        </button>
                    </form>
                </>
            )}

            {step === 'code' && (
                <>
                    <Headline size="card">Enter your code</Headline>
                    <p>
                        We sent a 6-digit code to <strong>{sentTo}</strong>. It expires in 10 minutes.
                        {isNew && ' Entering it creates your account.'}
                    </p>
                    {devCode && <p className="f27-id">Test mode: your code is <strong>{devCode}</strong></p>}
                    <form onSubmit={verify}>
                        <div className="k-field">
                            <label htmlFor="code">6-digit code</label>
                            <input
                                id="code"
                                className="k-input f27-code"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                pattern="\d{6}"
                                maxLength={6}
                                value={code}
                                onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
                                required
                                autoFocus
                            />
                        </div>
                        <ErrorNote message={error} />
                        <TagButton type="submit" full waiting={busy} disabled={code.length !== 6}>{busy ? 'Checking…' : 'Log in'}</TagButton>
                        <div className="f27-links">
                            <button type="button" className="k-link f27-link" disabled={resendIn > 0 || busy} onClick={() => start(isNew)}>
                                {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
                            </button>
                            <button type="button" className="k-link f27-link" onClick={() => { setStep('identify'); setError(''); }}>
                                Change email or phone
                            </button>
                        </div>
                    </form>
                </>
            )}
        </Card>
    );

    return (
        <PageHero
            photo={PAGES27.valley} position="55% 50%"
            eyebrow="Ride With The Warriors"
            title={<>Your rider <Em>account</Em></>}
            lead="Your entries, riders and tickets in one place."
            aside={card}
        />
    );
};

export default LoginPage;
