import { useId, type InputHTMLAttributes } from 'react';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    /** What is wrong, in a few words; turns the line red. */
    error?: string | null;
    /** Takes the whole row of a two-column form. */
    wide?: boolean;
}

/** A labelled box. */
export function TextField({ label, error, wide, ...input }: TextFieldProps) {
    const id = useId();
    return (
        <div className={`ui-field${wide ? ' is-wide' : ''}`}>
            <label htmlFor={id}>{label}</label>
            <input id={id} className="ui-in" autoComplete="off" {...input} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} />
            {error && <small id={`${id}-error`} role="alert">{error}</small>}
        </div>
    );
}

interface ChoiceFieldProps {
    label: string;
    value: string;
    options: readonly (readonly [value: string, label: string])[];
    onChange: (value: string) => void;
    wide?: boolean;
}

/** Pick one of a few, all in sight. */
export function ChoiceField({ label, value, options, onChange, wide }: ChoiceFieldProps) {
    const name = useId();
    return (
        <fieldset className={`ui-field${wide ? ' is-wide' : ''}`}>
            <legend>{label}</legend>
            <div className="ui-choice">
                {options.map(([v, l]) => <label key={v}><input type="radio" name={name} value={v} checked={v === value} onChange={() => onChange(v)} />{l}</label>)}
            </div>
        </fieldset>
    );
}
