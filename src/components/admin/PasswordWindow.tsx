import { useState, type FormEvent } from 'react';
import { adminApi } from './api/adminApi';
import { useSave } from './hooks/useSave';
import { passwordMistakes } from './passwordRules';
import { Button } from './ui/Button';
import { ErrorBanner } from './ui/Feedback';
import PasswordField from './ui/PasswordField';
import Window from './ui/Window';

/** An admin changes their own password. */
export default function PasswordWindow({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
    const [form, setForm] = useState({ current: '', password: '', confirm: '' });
    const [tried, setTried] = useState(false);
    const { busy, error, save } = useSave('The password could not be changed. Please try again.');
    const mistakes = { current: form.current ? null : 'Write your password of now.', ...passwordMistakes(form.password, form.confirm) };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (Object.values(mistakes).some(Boolean)) return;
        save(() => adminApi.auth.changePassword(form.current, form.password), onDone);
    };
    const box = (key: keyof typeof form, label: string, autoComplete: string) => (
        <PasswordField label={label} value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} autoComplete={autoComplete} error={tried ? mistakes[key] : null} />
    );

    return (
        <Window small title="Change your password" sub="You stay signed in here. Other devices are signed out." busy={busy} onClose={onClose}>
            <form className="al-form" onSubmit={submit} noValidate>
                {box('current', 'Password now', 'current-password')}
                {box('password', 'New password', 'new-password')}
                {box('confirm', 'New password again', 'new-password')}
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button kind="quiet" disabled={busy} onClick={onClose}>Close</Button>
                    <Button kind="main" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</Button>
                </div>
            </form>
        </Window>
    );
}
