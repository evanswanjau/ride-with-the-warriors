import { useState, type FormEvent, type ReactNode } from 'react';
import { useSave } from '../hooks/useSave';
import Avatar from './Avatar';
import { Button } from './Button';
import Facts, { type Fact } from './Facts';
import { ErrorBanner } from './Feedback';
import { TextField } from './Field';
import Window from './Window';

interface ConfirmWindowProps {
    title: string;
    /** What will happen, in a sentence or two. */
    body: ReactNode;
    /** Numbers to decide by. */
    facts?: readonly Fact[];
    /** Everyone or everything affected. */
    names?: { name: string; note?: string }[];
    /** Ask why; the text goes to `onConfirm`. */
    reason?: boolean | { label: string; maxLength: number };
    confirmLabel: string;
    keepLabel: string;
    danger?: boolean;
    onConfirm: (reason: string) => Promise<unknown>;
    onDone: () => void;
    onClose: () => void;
}

/** "Are you sure?" for anything that removes or stops something. A failure shows inside it and it stays open. */
export default function ConfirmWindow({ title, body, facts, names, reason, confirmLabel, keepLabel, danger, onConfirm, onDone, onClose }: ConfirmWindowProps) {
    const [text, setText] = useState('');
    const [tried, setTried] = useState(false);
    const { busy, error, save } = useSave('That did not work. Please try again.');
    const ask = typeof reason === 'object' ? reason : { label: 'Reason', maxLength: 500 };
    const mistake = reason && text.trim().length < 3 ? 'Write a short reason.' : null;

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (!mistake) save(() => onConfirm(text.trim()), onDone);
    };

    return (
        <Window small title={title} busy={busy} onClose={onClose}>
            <form onSubmit={submit} noValidate>
                <p>{body}</p>
                {!!names?.length && <ul className="ui-people is-boxed">{names.map((n, i) => <li key={i}><Avatar name={n.name} /><b>{n.name}</b><span>{n.note}</span></li>)}</ul>}
                {!!facts?.length && <Facts facts={facts} />}
                {reason && <TextField wide label={ask.label} value={text} onChange={e => setText(e.target.value)} maxLength={ask.maxLength} error={tried ? mistake : null} />}
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button disabled={busy} onClick={onClose}>{keepLabel}</Button>
                    <Button kind={danger ? 'danger' : 'main'} type="submit" disabled={busy}>{busy ? 'Please wait…' : confirmLabel}</Button>
                </div>
            </form>
        </Window>
    );
}
