import { useLocation, useSearchParams } from 'react-router-dom';

/**
 * A list's filters, kept in the address only: a link can open a filtered list, Back returns to the
 * same one, and the menu's plain link clears them. Where the page was opened from (BackLink) is kept. Several values of one filter are joined with commas.
 */
export function useUrlFilters() {
    const [params, setParams] = useSearchParams();
    const { state } = useLocation();
    const get = (key: string) => params.get(key) ?? '';
    const list = (key: string) => get(key).split(',').filter(Boolean);
    /** Sets the given filters (empty removes one) and goes back to page 1 unless a page is given. */
    const set = (patch: Record<string, string | string[]>) => setParams(old => {
        const next = new URLSearchParams(old);
        next.delete('page');
        for (const [key, value] of Object.entries(patch)) {
            const text = String(value);
            if (text) next.set(key, text); else next.delete(key);
        }
        return next;
    }, { replace: true, state });
    return { get, list, set };
}
