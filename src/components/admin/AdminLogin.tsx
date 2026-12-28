import { useState, type FormEvent } from 'react';
import type { AdminUser } from '../../types';
import AdminAuthShell from './AdminAuthShell';
import { adminApi } from './api/adminApi';
import { errorMessage } from './api/http';
import ForgotPassword from './ForgotPassword';
import { Button } from './ui/Button';
import { ErrorBanner } from './ui/Feedback';
import { TextField } from './ui/Field';
import PasswordField from './ui/PasswordField';

interface AdminLoginProps {
    onLogin: (token: string, admin: AdminUser) => void;
    onBack: () => void;
}

export default function AdminLogin({ onLogin, onBack }: AdminLoginProps) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [tried, setTried] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [forgot, setForgot] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        setError(null);
        if (!email.trim() || !password) return;
        setBusy(true);
        try {
            const { token, admin } = await adminApi.auth.login(email.trim(), password);
            onLogin(token, admin);
        } catch (err) {
            setError(errorMessage(err, 'You could not be signed in. Please try again.'));
        } finally {
            setBusy(false);
        }
    };

    if (forgot) return <ForgotPassword email={email} onBack={onBack} onSignIn={() => { setForgot(false); setError(null); setTried(false); }} />;
    return (
        <AdminAuthShell onBack={onBack} title="Admin sign in" sub="For event staff only.">
            <form className="al-form" onSubmit={submit} noValidate>
                <TextField label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter email address" autoComplete="email" autoFocus error={tried && !email.trim() ? 'Write your email.' : null} />
                <PasswordField label="Password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" error={tried && !password ? 'Write your password.' : null} />
                {error && <div role="alert"><ErrorBanner message={error} /></div>}
                <Button kind="main" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
                <Button kind="quiet" disabled={busy} onClick={() => setForgot(true)}>Forgot your password?</Button>
            </form>
        </AdminAuthShell>
    );
}
