/**
 * The rider step saves as you go, but a form only reaches the server when its own button is
 * pressed. Each open form registers here; the footer's Review saves every filled one first, and
 * stops at one it cannot save (a missing name, a bad phone number) so nothing typed is lost.
 */
import { createContext, useContext, useEffect, useRef, type RefObject } from 'react';

export interface PendingForm {
    /** Something typed here is not on the server yet. */
    pending: () => boolean;
    /** Saves it; false when it could not (its own message then says why). */
    save: () => Promise<boolean>;
    /** Where to send the rider when it could not be saved. */
    element: () => HTMLElement | null;
}

export type SaveResult = { ok: true } | { ok: false; element: HTMLElement | null };

/** Saves each pending form in page order; stops at the first that cannot be saved. */
export async function saveOpenForms(forms: Iterable<PendingForm>): Promise<SaveResult> {
    for (const form of forms) {
        if (!form.pending()) continue;
        if (!await form.save()) return { ok: false, element: form.element() };
    }
    return { ok: true };
}

/** Focuses the first field of a form that could not be saved, or the form itself. */
export function focusForm(el: HTMLElement | null) {
    if (!el) return;
    const field = el.querySelector<HTMLElement>('[aria-invalid="true"], input, select, textarea') ?? el;
    el.scrollIntoView?.({ block: 'center' });
    field.focus();
}

/** The open forms of the rider step; outside it a form registers nowhere. */
export const PendingForms = createContext<Set<PendingForm> | null>(null);

/**
 * Registers a form while it is on the page. `pending` and `save` are read when Review is pressed,
 * so they always see the form's latest values.
 */
export function usePendingForm(ref: RefObject<HTMLElement | null>, pending: () => boolean, save: () => Promise<boolean>) {
    const registry = useContext(PendingForms);
    const latest = useRef({ pending, save });
    useEffect(() => { latest.current = { pending, save }; });
    useEffect(() => {
        if (!registry) return;
        const entry: PendingForm = {
            pending: () => latest.current.pending(),
            save: () => latest.current.save(),
            element: () => ref.current,
        };
        registry.add(entry);
        return () => { registry.delete(entry); };
    }, [registry, ref]);
}
