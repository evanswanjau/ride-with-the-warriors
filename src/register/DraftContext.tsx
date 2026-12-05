/**
 * The account's saved draft, shared by every step. The server holds it: each step saves its
 * change and shows the draft the server sends back, so a refresh (or another phone) picks up
 * exactly where the rider left off.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { entriesApi, PublicApiError, type Draft } from '../publicApi';

interface DraftState {
    draft: Draft | null;
    loading: boolean;
    busy: boolean;
    error: string;
    /** Code of the last refusal (e.g. RIDER_CAP_REACHED), so a step can offer the right way out. */
    errorCode: string;
    /** The military entry (/military/register): free when declared, as in 2026. */
    military: boolean;
    /** '/register' or '/military/register'. */
    base: string;
    /** Runs a save; shows its draft, or its error. Resolves to the reply, or null when refused. */
    save: <T>(call: () => Promise<T>) => Promise<T | null>;
    clearError: () => void;
}

const Ctx = createContext<DraftState | null>(null);

const hasDraft = (v: unknown): v is { draft: Draft | null } => !!v && typeof v === 'object' && 'draft' in v;

export function DraftProvider({ military, children }: { military: boolean; children: ReactNode }) {
    const [draft, setDraft] = useState<Draft | null>(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [errorCode, setErrorCode] = useState('');

    useEffect(() => {
        let live = true;
        entriesApi.draft()
            .then(r => { if (live) setDraft(r.draft); })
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
            if (hasDraft(reply)) setDraft(reply.draft);
            return reply;
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
            setErrorCode(e instanceof PublicApiError ? e.code : '');
            return null;
        } finally {
            setBusy(false);
        }
    }, []);

    const value = useMemo<DraftState>(() => ({
        draft, loading, busy, error, errorCode, military,
        base: military ? '/military/register' : '/register',
        save,
        clearError: () => { setError(''); setErrorCode(''); },
    }), [draft, loading, busy, error, errorCode, military, save]);

    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDraft(): DraftState {
    const v = useContext(Ctx);
    if (!v) throw new Error('useDraft outside DraftProvider');
    return v;
}
