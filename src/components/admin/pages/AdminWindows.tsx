import { useId, useState, type FormEvent } from 'react';
import type { AdminAccount } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useSave } from '../hooks/useSave';
import { ROLE_LABELS, ROLE_NOTES, type AdminRole } from '../roles';
import { Button } from '../ui/Button';
import { ErrorBanner } from '../ui/Feedback';
import { TextField } from '../ui/Field';
import Window from '../ui/Window';

const ROLES: AdminRole[] = ['viewer', 'admin', 'super_admin'];

/** The three roles, each with what it may do. */
function RoleField({ value, onChange }: { value: AdminRole; onChange: (role: AdminRole) => void }) {
    const name = useId();
    return (
        <fieldset className="ui-field is-wide">
            <legend>Role</legend>
            <div className="am-roles">
                {ROLES.map(r => <label key={r}><input type="radio" name={name} value={r} checked={r === value} onChange={() => onChange(r)} /><b>{ROLE_LABELS[r]}</b><small>{ROLE_NOTES[r]}</small></label>)}
            </div>
        </fieldset>
    );
}

interface Props {
    onClose: () => void;
    onDone: (message: string) => void;
}

/** Emails someone a link to choose their password. */
export function InviteWindow({ onClose, onDone }: Props) {
    const [form, setForm] = useState({ name: '', email: '', role: 'admin' as AdminRole });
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
        if (mistakes.name || mistakes.email) return;
        save(() => adminApi.admins.invite({ ...form, email }), () => onDone(`Invite sent to ${email}. The link works once, for 48 hours.`));
    };

    return (
        <Window title="Invite an admin" sub="They get an email with a link to choose their password." busy={busy} onClose={onClose}>
            <form onSubmit={submit} noValidate>
                <TextField label="Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} maxLength={120} error={tried ? mistakes.name : null} />
                <TextField label="Email" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} maxLength={200} error={tried ? mistakes.email : null} />
                <RoleField value={form.role} onChange={role => setForm(f => ({ ...f, role }))} />
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button kind="quiet" disabled={busy} onClick={onClose}>Close</Button>
                    <Button kind="main" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send invite'}</Button>
                </div>
            </form>
        </Window>
    );
}

/** Another role. The button says what will be done, so nothing changes by a slip in a list. */
export function RoleWindow({ account: a, you, onClose, onDone }: Props & { account: AdminAccount; you: boolean }) {
    const [role, setRole] = useState(a.role as AdminRole);
    const { busy, error, save } = useSave('The role could not be changed. Please try again.');
    const label = ROLE_LABELS[role].toLowerCase();

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (role !== a.role) save(() => adminApi.admins.update(a.id, { role }), () => onDone(`${a.name} is now ${label}.`));
    };

    return (
        <Window title={`Role of ${a.name}`} sub={a.email} person={a.name} busy={busy} onClose={onClose}>
            <form onSubmit={submit} noValidate>
                <RoleField value={role} onChange={setRole} />
                {you && role !== a.role && <div className="cm-warn is-wide">This is your own account. You will no longer be able to open this page.</div>}
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button kind="quiet" disabled={busy} onClick={onClose}>Close</Button>
                    <Button kind="main" type="submit" disabled={busy || role === a.role}>{busy ? 'Saving…' : role === a.role ? 'Change role' : `Make ${label}`}</Button>
                </div>
            </form>
        </Window>
    );
}
