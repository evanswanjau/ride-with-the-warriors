import { useState, type FormEvent } from 'react';
import type { AdminRegistration } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useSave } from '../hooks/useSave';
import { Button } from '../ui/Button';
import { kenyaToday } from '../ui/dates';
import { ErrorBanner } from '../ui/Feedback';
import { ChoiceField, TextField } from '../ui/Field';
import Window from '../ui/Window';
import { fullName } from './registrationFields';
import { KIT_SIZES } from './registrationFilters';
import { changedFields, reasonMistake, riderForm, riderMistakes, type RiderForm } from './riderForm';

interface Props {
    reg: AdminRegistration;
    onClose: () => void;
    /** Saved; says what was done. */
    onDone: (message: string) => void;
}

/** Corrects a rider's details, with a reason that is kept. */
export default function EditRiderWindow({ reg, onClose, onDone }: Props) {
    const [before] = useState(() => riderForm(reg));
    const [form, setForm] = useState(before);
    const [reason, setReason] = useState('');
    // Mistakes show after the first try to save, then follow the typing.
    const [tried, setTried] = useState(false);
    const { busy, error, save } = useSave('Could not save the details');

    const edit = changedFields(before, form);
    const changed = Object.keys(edit).length > 0;
    const mistakes = tried ? riderMistakes(edit, kenyaToday()) : {};
    const box = (key: keyof RiderForm) => ({ value: form[key], error: mistakes[key], onChange: (e: { target: { value: string } }) => setForm(f => ({ ...f, [key]: e.target.value })) });
    const sizes = [...new Set([...KIT_SIZES, before.tshirtSize].filter(Boolean))].map(s => [s, s] as const);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (Object.keys(riderMistakes(edit, kenyaToday())).length || reasonMistake(reason)) return;
        save(() => adminApi.registrations.editDetails(reg.id, { ...edit, reason: reason.trim() }), () => onDone(`${fullName(reg)} saved.`));
    };

    return (
        <Window title={`Edit ${fullName(reg)}`} person={fullName(reg)} busy={busy} onClose={onClose}>
            <form onSubmit={submit} noValidate>
                <TextField label="First name" {...box('firstName')} />
                <TextField label="Last name" {...box('lastName')} />
                <TextField label="Phone" inputMode="tel" {...box('phoneNumber')} />
                <TextField label="Email" type="email" {...box('email')} />
                <TextField label="Date of birth" type="date" max={kenyaToday()} {...box('dob')} />
                <ChoiceField label="Kit size" value={form.tshirtSize} options={sizes} onChange={tshirtSize => setForm(f => ({ ...f, tshirtSize }))} />
                <TextField label="Emergency contact" {...box('emergencyContactName')} />
                <TextField label="Emergency phone" inputMode="tel" {...box('emergencyPhone')} />
                <TextField wide label="Reason for the change" value={reason} onChange={e => setReason(e.target.value)} maxLength={500} placeholder="For example, rider gave a new number" error={tried ? reasonMistake(reason) : null} />
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button kind="quiet" disabled={busy} onClick={onClose}>Close</Button>
                    <Button kind="main" type="submit" disabled={busy || !changed} title={changed ? undefined : 'Nothing was changed yet'}>{busy ? 'Saving…' : 'Save changes'}</Button>
                </div>
            </form>
        </Window>
    );
}
