import { useState, type FormEvent } from 'react';
import type { AdminAccount } from '../../../adminTypes';
import { pickOf, type Pick } from '../access';
import { adminApi } from '../api/adminApi';
import { useSave } from '../hooks/useSave';
import { Button } from '../ui/Button';
import { ErrorBanner } from '../ui/Feedback';
import { TextField } from '../ui/Field';
import Window from '../ui/Window';
import AccessField from './AccessField';

const NO_AREA = 'Tick at least one.';
/** What is sent: a super admin needs no ticks. */
const chosen = (p: Pick) => ({ role: p.role, ...(p.role === 'super_admin' ? {} : { areas: p.areas }) });
const unticked = (p: Pick) => p.role !== 'super_admin' && p.areas.length === 0;

interface Props {
    onClose: () => void;
    onDone: (message: string) => void;
}

/** Emails someone a link to choose their password. */
export function InviteWindow({ onClose, onDone }: Props) {
    const [form, setForm] = useState({ name: '', email: '' });
    const [access, setAccess] = useState<Pick>({ role: 'admin', areas: [], jobs: [] });
    const [tried, setTried] = useState(false);
    const { busy, error, save } = useSave('The invite could not be sent. Please try again.');
    const email = form.email.trim();
    const mistakes = {
        name: form.name.trim() ? null : 'Write their name.',
        email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? null : 'Check the email.',
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (mistakes.name || mistakes.email || unticked(access)) return;
        save(() => adminApi.admins.invite({ name: form.name.trim(), email, ...chosen(access) }), () => onDone(`Invite sent to ${email}. The link works once, for 48 hours.`));
    };

    return (
        <Window title="Invite an admin" sub="They get an email with a link to choose their password." busy={busy} onClose={onClose}>
            <form onSubmit={submit} noValidate>
                <TextField label="Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} maxLength={120} error={tried ? mistakes.name : null} />
                <TextField label="Email" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} maxLength={200} error={tried ? mistakes.email : null} />
                <AccessField value={access} onChange={setAccess} error={tried && unticked(access) ? NO_AREA : null} />
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button kind="quiet" disabled={busy} onClick={onClose}>Close</Button>
                    <Button kind="main" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send invite'}</Button>
                </div>
            </form>
        </Window>
    );
}

/** What someone who has an account may open. It counts from their next click. */
export function AccessWindow({ account: a, you, onClose, onDone }: Props & { account: AdminAccount; you: boolean }) {
    const [before] = useState(() => pickOf(a));
    const [access, setAccess] = useState(before);
    const [tried, setTried] = useState(false);
    const { busy, error, save } = useSave('The access could not be changed. Please try again.');
    const same = JSON.stringify(chosen(access)) === JSON.stringify(chosen(before));

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (!same && !unticked(access)) save(() => adminApi.admins.update(a.id, chosen(access)), () => onDone(`Access of ${a.name} saved.`));
    };

    return (
        <Window title={`What ${a.name} can use`} sub={a.email} person={a.name} busy={busy} onClose={onClose}>
            <form onSubmit={submit} noValidate>
                <AccessField value={access} onChange={setAccess} error={tried && unticked(access) ? NO_AREA : null} />
                {you && before.role === 'super_admin' && access.role !== 'super_admin' && <div className="cm-warn is-wide">This is your own account. You will no longer be able to open this page.</div>}
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button kind="quiet" disabled={busy} onClick={onClose}>Close</Button>
                    <Button kind="main" type="submit" disabled={busy || same}>{busy ? 'Saving…' : 'Save access'}</Button>
                </div>
            </form>
        </Window>
    );
}
