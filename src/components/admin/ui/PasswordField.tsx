import { useId, useState, type InputHTMLAttributes } from 'react';
import { LuEye, LuEyeOff } from 'react-icons/lu';

/** A labelled password box with an eye to see what was typed. */
export default function PasswordField({ label, error, ...input }: { label: string; error?: string | null } & InputHTMLAttributes<HTMLInputElement>) {
    const id = useId();
    const [shown, setShown] = useState(false);
    return (
        <div className="ui-field">
            <label htmlFor={id}>{label}</label>
            <div className="ui-pass">
                <input id={id} className="ui-in" {...input} type={shown ? 'text' : 'password'} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} />
                <button type="button" title={shown ? 'Hide what is typed' : 'Show what is typed'} aria-pressed={shown} onClick={() => setShown(!shown)}>{shown ? <LuEyeOff aria-hidden /> : <LuEye aria-hidden />}</button>
            </div>
            {error && <small id={`${id}-error`} role="alert">{error}</small>}
        </div>
    );
}
