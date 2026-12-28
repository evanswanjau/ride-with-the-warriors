import { useEffect, useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { LuX } from 'react-icons/lu';
import Avatar from './Avatar';

interface WindowProps {
    title: string;
    /** One line under the title. */
    sub?: ReactNode;
    /** Shows the person's initials beside the title. */
    person?: string;
    small?: boolean;
    /** While saving, the window stays open. */
    busy?: boolean;
    onClose: () => void;
    children: ReactNode;
}

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)';

/**
 * A small window over the page. The rest of the page cannot be reached while it is open, Tab goes
 * round inside it, Escape closes it, and focus returns to what opened it. A click beside it does
 * nothing, so half-typed work is not lost.
 */
export default function Window({ title, sub, person, small, busy, onClose, children }: WindowProps) {
    const box = useRef<HTMLDialogElement>(null);
    const heading = useId();
    const state = useRef({ busy, onClose });
    useEffect(() => { state.current = { busy, onClose }; });

    useLayoutEffect(() => {
        const dialog = box.current!;
        const opener = document.activeElement as HTMLElement | null;
        dialog.showModal();
        dialog.querySelector<HTMLElement>('form :is(input, select, textarea)')?.focus();
        const cancel = (e: Event) => {
            e.preventDefault();
            if (!state.current.busy) state.current.onClose();
        };
        dialog.addEventListener('cancel', cancel);
        return () => {
            dialog.removeEventListener('cancel', cancel);
            dialog.close();
            opener?.focus({ preventScroll: true });
        };
    }, []);

    const onKeyDown = (e: KeyboardEvent) => {
        // Handled here as well: a browser lets a second Escape close a dialog without asking.
        if (e.key === 'Escape') { e.preventDefault(); if (!busy) onClose(); return; }
        if (e.key !== 'Tab') return;
        const items = [...box.current!.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(el => el.offsetParent !== null);
        const [first, last] = [items[0], items.at(-1)];
        const at = document.activeElement;
        if (e.shiftKey ? at === first || at === box.current : at === last) {
            e.preventDefault();
            (e.shiftKey ? last : first)?.focus();
        }
    };

    return (
        <dialog ref={box} className={`ui-win${small ? ' is-small' : ''}`} aria-labelledby={heading} onKeyDown={onKeyDown}>
            <div className="ui-win-head">
                {person && <Avatar name={person} />}
                <div><h2 id={heading}>{title}</h2>{sub && <p>{sub}</p>}</div>
                <button type="button" className="ui-icon" aria-label="Close" disabled={busy} onClick={onClose}><LuX aria-hidden /></button>
            </div>
            {children}
        </dialog>
    );
}
