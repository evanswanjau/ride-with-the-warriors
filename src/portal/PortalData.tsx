import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { entriesApi } from '../publicApi';
import { hasNextYear, type OpenDraft } from './EntryCard';
import { NEXT_EVENT } from './event';
import { yearFromParam } from './format';
import type { History } from './types';

/**
 * Loads GET /me/history for the selected year and shares it with every portal screen.
 * The last good copy is kept in localStorage so bibs and QR codes still open on race
 * day with no signal. A ?year= in the address picks the first year loaded, so a link
 * to a 2026 entry still opens it after a reload.
 */

interface PortalDataState {
    history: History | null;
    /** The account's open draft, if any: a free or unfinished one is settled on its review step. */
    draft: OpenDraft | null;
    /** The account has an entry for the next ride that is not cancelled, so past entries don't offer it. */
    registeredNext: boolean;
    year: number | null;
    loading: boolean;
    error: string;
    /** True when what's shown came from this device's saved copy, not the server. */
    offline: boolean;
    setYear: (year: number) => void;
    reload: () => Promise<void>;
}

const Ctx = createContext<PortalDataState | null>(null);

const CACHE_PREFIX = 'rwtwPortal:';
const cacheKey = (accountId: string, year: number | 'latest') => `${CACHE_PREFIX}${accountId}:${year}`;

function readCache(key: string): History | null {
    try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as History) : null;
    } catch {
        return null;
    }
}

function writeCache(key: string, value: History) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        /* storage full or blocked: the portal still works online */
    }
}

/** Removes every saved portal copy on this device (used on log out). */
// eslint-disable-next-line react-refresh/only-export-components
export function clearPortalCache() {
    try {
        Object.keys(localStorage).filter(k => k.startsWith(CACHE_PREFIX)).forEach(k => localStorage.removeItem(k));
    } catch {
        /* nothing to clear */
    }
}

export function PortalDataProvider({ children }: { children: ReactNode }) {
    const { account, apiFetch } = useAuth();
    const [params] = useSearchParams();
    // Only the first load follows the address; after that the year buttons decide.
    const [firstYear] = useState(() => yearFromParam(params.get('year')));
    // Show this device's saved copy straight away; the server copy replaces it.
    const [history, setHistory] = useState<History | null>(() => (account ? readCache(cacheKey(account.id, firstYear ?? 'latest')) : null));
    const [year, setYearState] = useState<number | null>(() => history?.year ?? null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [offline, setOffline] = useState(false);
    const [draft, setDraft] = useState<OpenDraft | null>(null);
    // The next ride's history, needed while another year is shown (see hasNextYear).
    const [nextHistory, setNextHistory] = useState<History | null>(() => (account ? readCache(cacheKey(account.id, NEXT_EVENT.year)) : null));
    const request = useRef(0);

    const loadDraft = useCallback(async () => {
        if (!account) return;
        setDraft(await entriesApi.draft().then(r => r.draft).catch(() => null));
    }, [account]);

    const loadNext = useCallback(async (shown: History) => {
        if (!account || !shown.years.includes(NEXT_EVENT.year)) return;
        if (shown.year === NEXT_EVENT.year) { setNextHistory(shown); return; }
        try {
            const res = await apiFetch(`/me/history?year=${NEXT_EVENT.year}`);
            if (!res.ok) return;
            const data: History = await res.json();
            setNextHistory(data);
            writeCache(cacheKey(account.id, NEXT_EVENT.year), data);
        } catch {
            /* no signal: the last known copy stays */
        }
    }, [account, apiFetch]);

    const load = useCallback(async (y: number | null) => {
        if (!account) return;
        const id = ++request.current;
        try {
            const res = await apiFetch(`/me/history${y ? `?year=${y}` : ''}`);
            if (!res.ok) throw new Error(String(res.status));
            const data: History = await res.json();
            if (id !== request.current) return;
            setHistory(data);
            setYearState(data.year);
            setError('');
            setOffline(false);
            writeCache(cacheKey(account.id, data.year), data);
            if (!y) writeCache(cacheKey(account.id, 'latest'), data);
            void loadNext(data);
        } catch {
            if (id !== request.current) return;
            const saved = readCache(cacheKey(account.id, y ?? 'latest'));
            if (saved) {
                setHistory(saved);
                setYearState(saved.year);
                setOffline(true);
                setError('');
            } else {
                setError('We could not load your entries. Check your connection and try again.');
            }
        } finally {
            if (id === request.current) setLoading(false);
        }
    }, [account, apiFetch, loadNext]);

    useEffect(() => {
        void load(firstYear);
        void loadDraft();
    }, [load, loadDraft, firstYear]);

    const setYear = useCallback((y: number) => {
        setLoading(true);
        void load(y);
    }, [load]);
    const reload = useCallback(async () => { await Promise.all([load(year), loadDraft()]); }, [load, loadDraft, year]);

    const registeredNext = hasNextYear(history, nextHistory);
    const value = useMemo(
        () => ({ history, draft, registeredNext, year, loading, error, offline, setYear, reload }),
        [history, draft, registeredNext, year, loading, error, offline, setYear, reload],
    );
    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePortalData(): PortalDataState {
    const ctx = useContext(Ctx);
    if (!ctx) throw new Error('usePortalData must be used inside <PortalDataProvider>');
    return ctx;
}
