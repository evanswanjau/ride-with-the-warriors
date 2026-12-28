import { useState, type FormEvent } from 'react';
import type { AdminUser } from '../../types';
import AdminAuthShell from './AdminAuthShell';
import { adminApi } from './api/adminApi';
import { errorMessage } from './api/http';
import { useLoad } from './hooks/useLoad';
import { ROLE_LABELS, ROLE_NOTES, type AdminRole } from './roles';
import { passwordMistakes } from './passwordRules';
import { Button } from './ui/Button';
import { ErrorBanner } from './ui/Feedback';
import PasswordField from './ui/PasswordField';

interface AcceptInviteProps {
    token: string;
    onAccepted: (token: string, admin: AdminUser) => void;
    onBack: () => void;
}

/** /admin/invite/:token — a new admin chooses their password from the emailed link, or an admin who forgot theirs sets a new one. */
export default function AcceptInvite({ token, onAccepted, onBack }: AcceptInviteProps) {
    const invite = useLoad(() => adminApi.auth.invite(token), token, 'This link is not valid.');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [tried, setTried] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const mistakes = passwordMistakes(password, confirm);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        setError(null);
        if (mistakes.password || mistakes.confirm) return;
        setSaving(true);
        try {
            const res = await adminApi.auth.acceptInvite(token, password);
            onAccepted(res.token, res.admin);
        } catch (err) {
            setError(errorMessage(err, 'Could not set your password. Try again.'));
        } finally {
            setSaving(false);
        }
    };

    const details = invite.data?.invite;
    const role = details?.role as AdminRole;

    return (
        <AdminAuthShell onBack={onBack} title={details?.reset ? 'Set a new password' : 'Set your password'} sub={details
            ? details.reset ? <>For {details.name}, {details.email}. Your other devices are signed out.</> : <>Welcome, {details.name}. You are joining as <strong>{ROLE_LABELS[role] ?? details.role}</strong> with {details.email}. {ROLE_NOTES[role]}</>
            : invite.loading ? 'Checking your link…' : 'This link cannot be used.'}>
            {details && (
                <form className="al-form" onSubmit={submit} noValidate>
                    <PasswordField label="New password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" autoFocus error={tried ? mistakes.password : null} />
                    <PasswordField label="Type it again" value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" error={tried ? mistakes.confirm : null} />
                    {error && <div role="alert"><ErrorBanner message={error} /></div>}
                    <Button kind="main" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Set password and sign in'}</Button>
                </form>
            )}
            {!details && !invite.loading && invite.error && <div role="alert"><ErrorBanner message={invite.error} onAction={invite.reload} /></div>}
        </AdminAuthShell>
    );
}
