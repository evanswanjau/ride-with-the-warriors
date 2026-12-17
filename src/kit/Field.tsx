/**
 * Form fields in The Route look. Same props as src/register/ui.tsx, plus `helper` and `error`,
 * so the register flow can swap its imports without changing its logic.
 * Each field is a real <label>; an error is tied to the input with aria-describedby.
 */
import { useId, type ReactNode } from 'react';

interface FieldShell { label: string; required?: boolean; helper?: ReactNode; error?: string }

function Field({ label, required, helper, error, children }: FieldShell & {
    children: (id: string, describedBy: string | undefined) => ReactNode;
}) {
    const id = useId();
    const noteId = `${id}-note`;
    const note = error || helper;
    return (
        <div className={error ? 'k-field k-field--err' : 'k-field'}>
            <label htmlFor={id}>
                {label}
                {required && <span aria-hidden="true"> *</span>}
            </label>
            {children(id, note ? noteId : undefined)}
            {note && <small id={noteId}>{error || helper}</small>}
        </div>
    );
}

export function TextField({ label, value, onChange, type = 'text', placeholder, required, autoComplete, max, inputMode, helper, error }: FieldShell & {
    value: string; onChange: (v: string) => void; type?: string; placeholder?: string;
    autoComplete?: string; max?: string; inputMode?: 'tel' | 'email' | 'numeric' | 'text';
}) {
    return (
        <Field label={label} required={required} helper={helper} error={error}>
            {(id, describedBy) => (
                <input
                    id={id} className="k-input" type={type} value={value} placeholder={placeholder} required={required}
                    autoComplete={autoComplete} max={max} inputMode={inputMode}
                    aria-invalid={error ? true : undefined} aria-describedby={describedBy}
                    onChange={(e) => onChange(e.target.value)}
                />
            )}
        </Field>
    );
}

export function SelectField({ label, value, onChange, options, required, placeholder = 'Choose', helper, error }: FieldShell & {
    value: string; onChange: (v: string) => void; options: readonly (readonly [string, string])[]; placeholder?: string;
}) {
    return (
        <Field label={label} required={required} helper={helper} error={error}>
            {(id, describedBy) => (
                <span className="k-select">
                    <select
                        id={id} className="k-input" value={value} required={required}
                        aria-invalid={error ? true : undefined} aria-describedby={describedBy}
                        onChange={(e) => onChange(e.target.value)}
                    >
                        <option value="">{placeholder}</option>
                        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
                    </select>
                </span>
            )}
        </Field>
    );
}

/** A form-level error: red, weight 600, announced. Nothing when empty. */
export function ErrorNote({ message }: { message: string }) {
    return message ? <p className="k-error" role="alert">{message}</p> : null;
}
