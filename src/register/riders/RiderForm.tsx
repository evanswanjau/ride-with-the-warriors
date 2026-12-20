/**
 * A rider's full details (individual and team riders, adults on a family entry, a team member
 * joining from an invite). Military entries ask for service, rank and unit, and take the service
 * number in place of the ID number, as in 2026.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { TagButton } from '../../kit';
import type { RiderFields } from '../../publicApi';
import { EMPTY_RIDER, fieldsOf, GENDERS, ID_HINT, ID_LABEL, isIdNumber, RANKS, SERVICES, TSHIRT_SIZES, type RiderForm as Values } from '../fields';
import { ErrorNote, LinkButton, SelectField, TextField } from '../ui';

const today = () => new Date().toISOString().slice(0, 10);

function RiderInputs({ values, set, military, idError }: { values: Values; set: (k: keyof Values, v: string) => void; military: boolean; idError: string }) {
    return (
        <div className="r27-fields">
            {military && (
                <>
                    <SelectField label="Service" value={values.service} onChange={v => set('service', v)} options={SERVICES} required />
                    <SelectField label="Rank" value={values.rank} onChange={v => set('rank', v)} options={RANKS} required />
                </>
            )}
            <TextField label="First name" value={values.firstName} onChange={v => set('firstName', v)} autoComplete="given-name" required />
            <TextField label="Last name" value={values.lastName} onChange={v => set('lastName', v)} autoComplete="family-name" required />
            <TextField label={military ? 'Service number' : ID_LABEL} value={values.idNumber} onChange={v => set('idNumber', v)} inputMode={military ? 'numeric' : 'text'} error={idError} required />
            {military && <TextField label="Unit" value={values.unit} onChange={v => set('unit', v)} placeholder="e.g. 1st Battalion" />}
            <TextField label="Date of birth" type="date" value={values.dob} onChange={v => set('dob', v)} max={today()} required />
            <SelectField label="Gender" value={values.gender} onChange={v => set('gender', v)} options={GENDERS} required />
            <TextField label="Email" type="email" value={values.email} onChange={v => set('email', v)} inputMode="email" placeholder="jane.doe@example.com" required />
            <TextField label="Phone number" type="tel" value={values.phoneNumber} onChange={v => set('phoneNumber', v)} inputMode="tel" placeholder="0712 345 678" required />
            <SelectField label="Full cycling kit size" value={values.tshirtSize} onChange={v => set('tshirtSize', v)} options={TSHIRT_SIZES} required />
            <TextField label="Emergency contact name" value={values.emergencyContactName} onChange={v => set('emergencyContactName', v)} required />
            <TextField label="Emergency contact phone" type="tel" value={values.emergencyPhone} onChange={v => set('emergencyPhone', v)} inputMode="tel" placeholder="07XX XXX XXX" required />
        </div>
    );
}

/** The form with its own Save button (`main`: the page's one main button); `onSave` resolves false when the server refused it. */
export function RiderFormPanel({ initial, military, editing, main, saveLabel, onSave, onCancel, error = '', busy }: {
    initial?: Values; military: boolean; editing?: boolean; main?: boolean; saveLabel: string;
    onSave: (fields: RiderFields) => Promise<unknown>; onCancel?: () => void; error?: string; busy?: boolean;
}) {
    const [values, setValues] = useState<Values>(initial ?? EMPTY_RIDER);
    const set = (k: keyof Values, v: string) => setValues(prev => ({ ...prev, [k]: v }));
    const [idError, setIdError] = useState('');
    const form = useRef<HTMLFormElement>(null);
    useEffect(() => { if (idError) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); }, [idError]);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const badId = !military && values.idNumber.trim() !== '' && !isIdNumber(values.idNumber);
        setIdError(badId ? ID_HINT : '');
        if (!badId) void onSave(fieldsOf(values, military, editing));
    };

    return (
        <form ref={form} className="r27-stack" onSubmit={submit} noValidate>
            <RiderInputs values={values} set={set} military={military} idError={idError} />
            <ErrorNote message={error} />
            <div className="r27-actions">
                <TagButton type="submit" variant={main ? 'main' : 'outline'} waiting={busy} disabled={!values.firstName.trim() || !values.lastName.trim()}>
                    {busy ? 'Saving…' : saveLabel}
                </TagButton>
                {onCancel && <LinkButton onClick={onCancel} disabled={busy}>Cancel</LinkButton>}
            </div>
        </form>
    );
}
