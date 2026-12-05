/**
 * Small building blocks of the registration screens, in today's look (the rd4-* styles of the
 * 2026 rider form). Each field is a real <label>, so phones and screen readers name it.
 */
import '../styles/registration/RegisterForm.css';
import { useId, type ReactNode } from 'react';
import type { Missing } from '../publicApi';

export const ArrowLeft = () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
    </svg>
);
export const ArrowRight = () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
    </svg>
);

export function Field({ label, children, hint, required }: { label: string; children: (id: string) => ReactNode; hint?: ReactNode; required?: boolean }) {
    const id = useId();
    return (
        <div className="rg-field">
            <div className="rg-field-head">
                <label htmlFor={id} className="rg-label">{label}{required && <span className="rg-required" aria-hidden>*</span>}</label>
                {hint}
            </div>
            {children(id)}
        </div>
    );
}

export function TextField({ label, value, onChange, type = 'text', placeholder, required, autoComplete, max, inputMode }: {
    label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; required?: boolean;
    autoComplete?: string; max?: string; inputMode?: 'tel' | 'email' | 'numeric' | 'text';
}) {
    return (
        <Field label={label} required={required}>
            {id => (
                <input id={id} className="rd4-input" type={type} value={value} placeholder={placeholder} required={required}
                    autoComplete={autoComplete} max={max} inputMode={inputMode} onChange={e => onChange(e.target.value)} />
            )}
        </Field>
    );
}

export function SelectField({ label, value, onChange, options, required, placeholder = 'Choose' }: {
    label: string; value: string; onChange: (v: string) => void; options: readonly (readonly [string, string])[]; required?: boolean; placeholder?: string;
}) {
    return (
        <Field label={label} required={required}>
            {id => (
                <div className="rd4-select-wrap">
                    <select id={id} className="rd4-input" value={value} required={required} onChange={e => onChange(e.target.value)}>
                        <option value="">{placeholder}</option>
                        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
                    </select>
                </div>
            )}
        </Field>
    );
}

export function ErrorNote({ message }: { message: string }) {
    return message ? <p className="rg-error" role="alert">{message}</p> : null;
}

/** What the server says the entry still needs, word for word. */
export function MissingList({ missing, title = 'Still to do' }: { missing: Missing[]; title?: string }) {
    if (missing.length === 0) return null;
    return (
        <div className="rg-missing" role="status" aria-label={title}>
            <p className="rg-missing-title">{title}</p>
            <ul>{missing.map((m, i) => <li key={`${m.code}-${m.riderId ?? m.inviteId ?? i}-${m.field ?? ''}`}>{m.message}</li>)}</ul>
        </div>
    );
}

export function StepFooter({ onBack, backLabel = 'Back', next, nextLabel, busy, disabled }: {
    onBack?: () => void; backLabel?: string; next?: () => void; nextLabel?: string; busy?: boolean; disabled?: boolean;
}) {
    return (
        <>
            {onBack ? <button type="button" className="rd4-back-btn" onClick={onBack} disabled={busy}><ArrowLeft /> {backLabel}</button> : <span />}
            {next && (
                <button type="button" className="rd4-cta-btn" onClick={next} disabled={busy || disabled}>
                    <span className="rd4-cta-shimmer" />
                    <span>{busy ? 'Saving…' : nextLabel}</span>{!busy && <ArrowRight />}
                </button>
            )}
        </>
    );
}

export const Card = ({ children, label }: { children: ReactNode; label?: string }) => (
    <section className="rd4-card rg-card" aria-label={label}>{children}</section>
);
