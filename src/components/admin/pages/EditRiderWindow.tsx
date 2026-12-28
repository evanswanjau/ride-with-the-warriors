import { useState, type FormEvent } from 'react';
import type { AdminRegistration } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useSave } from '../hooks/useSave';
import { Button } from '../ui/Button';
import { kenyaToday } from '../ui/dates';
import ConfirmWindow from '../ui/ConfirmWindow';
import { ErrorBanner } from '../ui/Feedback';
import { kes } from '../ui/format';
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

const GENDERS = [['female', 'Woman'], ['male', 'Man']] as const;

/** Corrects a rider's details, with a reason that is kept. */
export default function EditRiderWindow({ reg, onClose, onDone }: Props) {
    const [before] = useState(() => riderForm(reg));
    const [form, setForm] = useState(before);
    const [reason, setReason] = useState('');
    // Mistakes show after the first try to save, then follow the typing.
    const [tried, setTried] = useState(false);
    const { busy, error, save } = useSave('Could not save the details');
    /** Saved, and the new birth date belongs to another category. */
    const [move, setMove] = useState<{ category: string; amountKes?: number } | null>(null);
    const name = fullName(reg);

    const edit = changedFields(before, form);
    const changed = Object.keys(edit).length > 0;
    const mistakes = tried ? riderMistakes(edit, kenyaToday()) : {};
    const box = (key: keyof RiderForm) => ({ value: form[key], error: mistakes[key], onChange: (e: { target: { value: string } }) => setForm(f => ({ ...f, [key]: e.target.value })) });
    const sizes = [...new Set([...KIT_SIZES, before.tshirtSize].filter(Boolean))].map(s => [s, s] as const);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (Object.keys(riderMistakes(edit, kenyaToday())).length || reasonMistake(reason)) return;
        let other: typeof move = null;
        save(async () => { other = (await adminApi.registrations.editDetails(reg.id, { ...edit, reason: reason.trim() })).categoryNow ?? null; },
            () => { if (other) setMove(other); else onDone(`${name} saved.`); });
    };

    if (move) {
        return (
            <ConfirmWindow
                title={`Move to ${move.category}?`}
                body={`The details are saved. At this age ${name} belongs in ${move.category}, not ${reg.category}. ${reg.bibNumber ? 'Moving gives them a new bib number. ' : ''}What they paid stays the same.`}
                facts={[['Now', reg.category], ['By age', move.amountKes === undefined ? move.category : `${move.category}, ${kes(move.amountKes)}`]]}
                confirmLabel="Move the rider"
                keepLabel={`Keep ${reg.category}`}
                onConfirm={() => adminApi.registrations.editDetails(reg.id, { reason: reason.trim(), applyCategory: true })}
                onDone={() => onDone(`${name} moved to ${move.category}.`)}
                onClose={() => onDone(`${name} saved, still in ${reg.category}.`)}
            />
        );
    }

    return (
        <Window title={`Edit ${fullName(reg)}`} person={fullName(reg)} busy={busy} onClose={onClose}>
            <form onSubmit={submit} noValidate>
                <TextField label="First name" {...box('firstName')} />
                <TextField label="Last name" {...box('lastName')} />
                <TextField label="Phone" inputMode="tel" {...box('phoneNumber')} />
                <TextField label="Email" type="email" {...box('email')} />
                <TextField label="Date of birth" type="date" max={kenyaToday()} {...box('dob')} />
                <ChoiceField label="Gender" value={form.gender.toLowerCase()} options={GENDERS} onChange={gender => setForm(f => ({ ...f, gender }))} />
                <ChoiceField wide label="Kit size" value={form.tshirtSize} options={sizes} onChange={tshirtSize => setForm(f => ({ ...f, tshirtSize }))} />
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
