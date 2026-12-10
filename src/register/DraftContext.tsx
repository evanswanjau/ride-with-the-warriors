/**
 * The account's saved draft, shared by every step. The server holds it: each step saves its
 * change and shows the draft the server sends back, so a refresh (or another phone) picks up
 * exactly where the rider left off.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { entriesApi, PublicApiError, type Draft } from '../publicApi';
import { retryAfterOf } from './pay/promptFlow';

interface DraftState {
    draft: Draft | null;
    loading: boolean;
    busy: boolean;
    error: string;
    /** Code of the last refusal (e.g. RIDER_CAP_REACHED), so a step can offer the right way out. */
    errorCode: string;
    /** After PLACES_HELD: seconds before trying again (counts down to 0). */
    wait: number;
    /** The military entry (/military/register): free once an admin approves it. */
    military: boolean;
    /** An approved military entry was changed (riders, type or circuit), so it waits for an admin again. */
    militaryReset: boolean;
    /** '/register' or '/military/register'. */
    base: string;
    /**
     * Runs a save; shows its draft, or its error. Resolves to the reply, or null when refused.
     * A refused save may have changed part of the entry (a save of several calls), so the draft
     * is read again and shown as the server has it.
     */
    save: <T>(call: () => Promise<T>) => Promise<T | null>;
    clearError: () => void;
}

const Ctx = createContext<DraftState | null>(null);

/** A draft change refused because an M-Pesa prompt for the entry is out (PAYMENT_IN_PROGRESS). */
const PROMPT_OUT = 'A payment prompt is already on your phone for this entry. Finish it (or let it expire) before changing the entry.';

const hasDraft = (v: unknown): v is { draft: Draft | null } => !!v && typeof v === 'object' && 'draft' in v;

export function DraftProvider({ military, children }: { military: boolean; children: ReactNode }) {
    const [draft, setDraft] = useState<Draft | null>(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [errorCode, setErrorCode] = useState('');
    const [wait, setWait] = useState(0);
    useEffect(() => {
        if (wait <= 0) return;
        const id = setTimeout(() => setWait(w => w - 1), 1000);
        return () => clearTimeout(id);
    }, [wait]);
    const [militaryReset, setMilitaryReset] = useState(false);
    /** The draft on screen, to compare with the one a save sends back. */
    const shown = useRef<Draft | null>(null);

    useEffect(() => {
        let live = true;
        entriesApi.draft()
            .then(r => { if (live) { shown.current = r.draft; setDraft(r.draft); } })
            .catch((e: unknown) => { if (live) setError(e instanceof Error ? e.message : 'Could not load your entry.'); })
            .finally(() => { if (live) setLoading(false); });
        return () => { live = false; };
    }, []);

    const save = useCallback(async <T,>(call: () => Promise<T>): Promise<T | null> => {
        setBusy(true);
        setError('');
        setErrorCode('');
        try {
            const reply = await call();
            if (hasDraft(reply)) {
                const was = shown.current?.military?.status;
                const now = reply.draft?.military?.status;
                if (was === 'APPROVED' && now === 'PENDING') setMilitaryReset(true);
                else if (now !== 'PENDING') setMilitaryReset(false);
                shown.current = reply.draft;
                setDraft(reply.draft);
            }
            return reply;
        } catch (e) {
            const code = e instanceof PublicApiError ? e.code : '';
            setError(code === 'PAYMENT_IN_PROGRESS' ? PROMPT_OUT : e instanceof Error ? e.message : 'Something went wrong. Please try again.');
            setErrorCode(code);
            setWait(code === 'PLACES_HELD' ? retryAfterOf(e) : 0);
            const fresh = await entriesApi.draft().catch(() => null);
            if (fresh) { shown.current = fresh.draft; setDraft(fresh.draft); }
            return null;
        } finally {
            setBusy(false);
        }
    }, []);

    const value = useMemo<DraftState>(() => ({
        draft, loading, busy, error, errorCode, wait, military, militaryReset,
        base: military ? '/military/register' : '/register',
        save,
        clearError: () => { setError(''); setErrorCode(''); setWait(0); },
    }), [draft, loading, busy, error, errorCode, wait, military, militaryReset, save]);

    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDraft(): DraftState {
    const v = useContext(Ctx);
    if (!v) throw new Error('useDraft outside DraftProvider');
    return v;
}
