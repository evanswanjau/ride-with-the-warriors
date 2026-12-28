import { useState, type FormEvent } from 'react';
import AdminAuthShell from './AdminAuthShell';
import { adminApi } from './api/adminApi';
import { useSave } from './hooks/useSave';
import { Button } from './ui/Button';
import { ErrorBanner } from './ui/Feedback';
import { TextField } from './ui/Field';

/** Emails an admin a link to set a new password. The answer is the same for any email, so nobody learns who is an admin. */
export default function ForgotPassword({ email: typed, onBack, onSignIn }: { email: string; onBack: () => void; onSignIn: () => void }) {
    const [email, setEmail] = useState(typed);
    const [tried, setTried] = useState(false);
    const [sent, setSent] = useState(false);
    const { busy, error, save } = useSave('The link could not be sent. Please try again.');

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (email.trim()) save(() => adminApi.auth.forgot(email.trim()), () => setSent(true));
    };

    if (sent) {
        return (
            <AdminAuthShell onBack={onBack} title="Check your email" sub={<>If <strong>{email.trim()}</strong> belongs to an admin, a link to set a new password is on its way. It works once, for 2 hours.</>}>
                <div className="al-form"><Button kind="main" onClick={onSignIn}>Back to sign in</Button></div>
            </AdminAuthShell>
        );
    }
    return (
        <AdminAuthShell onBack={onBack} title="Forgot your password?" sub="Write your admin email. We send you a link to set a new one.">
            <form className="al-form" onSubmit={submit} noValidate>
                <TextField label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" autoFocus error={tried && !email.trim() ? 'Write your email.' : null} />
                {error && <div role="alert"><ErrorBanner message={error} /></div>}
                <Button kind="main" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send me a link'}</Button>
                <Button kind="quiet" disabled={busy} onClick={onSignIn}>Back to sign in</Button>
            </form>
        </AdminAuthShell>
    );
}
