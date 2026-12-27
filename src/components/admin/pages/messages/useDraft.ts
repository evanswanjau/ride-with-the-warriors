import { useEffect, useState } from 'react';

/** What is being written. */
export interface Draft {
    mode: 'sms' | 'email' | 'both';
    subject: string;
    message: string;
    /** People typed in by hand. */
    phones: string;
    emails: string;
}

const KEY = 'rwtw-admin-message';
const EMPTY: Draft = { mode: 'email', subject: '', message: '', phones: '', emails: '' };

function saved(): Draft {
    try { return { ...EMPTY, ...(JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Partial<Draft>) }; } catch { return EMPTY; }
}

/** The message being written, kept in this browser tab, so a look at the riders does not lose it. */
export function useDraft() {
    const [draft, setDraft] = useState(saved);
    useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(draft)); } catch { /* the page works without it */ } }, [draft]);
    return { draft, change: (patch: Partial<Draft>) => setDraft(d => ({ ...d, ...patch })) };
}
