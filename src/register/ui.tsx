/**
 * Small building blocks of the registration screens, on The Route kit. Fields are the kit's:
 * each is a real <label>, so phones and screen readers name it.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { BottomBar, Eyebrow, TagButton } from '../kit';
import type { Missing } from '../publicApi';
import './register27.css';

export { SelectField, TextField } from '../kit';

/** Why a save was refused. Comes into view, as the button pressed may be far below it. */
export function ErrorNote({ message }: { message: string }) {
    const box = useRef<HTMLParagraphElement>(null);
    useEffect(() => { if (message) box.current?.scrollIntoView({ block: 'nearest' }); }, [message]);
    return message ? <p ref={box} className="k-error r27-error" role="alert">{message}</p> : null;
}

/** What the server says the entry still needs, word for word. */
export function MissingList({ missing, title = 'Still to do' }: { missing: Missing[]; title?: string }) {
    if (missing.length === 0) return null;
    return (
        <div className="r27-missing" role="status" aria-label={title}>
            <Eyebrow>{title}</Eyebrow>
            <ul>{missing.map((m, i) => <li key={`${m.code}-${m.riderId ?? m.inviteId ?? i}-${m.field ?? ''}`}>{m.message}</li>)}</ul>
        </div>
    );
}

/** The bar at the bottom of every step: what is being entered, back, and the one main button. */
export function StepFooter({ summary, total, onBack, backLabel = 'Back', next, nextLabel, busy, busyLabel = 'Saving…', disabled }: {
    summary: ReactNode; total?: string;
    onBack?: () => void; backLabel?: string; next?: () => void; nextLabel?: string; busy?: boolean; busyLabel?: string; disabled?: boolean;
}) {
    return (
        <BottomBar
            summary={summary}
            total={total}
            action={next && <TagButton onClick={next} waiting={busy} disabled={disabled}>{busy ? busyLabel : nextLabel}</TagButton>}
            back={onBack && <button type="button" onClick={onBack} disabled={busy}>{backLabel}</button>}
        />
    );
}

export const Card = ({ children, label }: { children: ReactNode; label?: string }) => (
    <section className="k-card r27-card" aria-label={label}>{children}</section>
);

/** A second action written as a link. `label` names it in full for screen readers. */
export const LinkButton = ({ label, onClick, disabled, children }: {
    children: ReactNode; onClick?: () => void; disabled?: boolean; label?: string;
}) => (
    <button type="button" className="r27-link" aria-label={label} onClick={onClick} disabled={disabled}>{children}</button>
);

/** An option card with a real radio, named by its title alone. A photo sits on the right. */
export function Choice({ name, title, checked, onChange, disabled, photo, above, children }: {
    name: string; title: string; checked: boolean; onChange: () => void; disabled?: boolean;
    photo?: ReactNode; above?: ReactNode; children?: ReactNode;
}) {
    return (
        <label className={checked ? 'k-opt k-opt--on' : 'k-opt'}>
            <input type="radio" name={name} aria-label={title} checked={checked} disabled={disabled} onChange={onChange} />
            <span className="k-opt__body">
                {above}
                <strong className="k-opt__title">{title}</strong>
                {children && <span className="k-opt__text">{children}</span>}
            </span>
            {photo}
        </label>
    );
}
