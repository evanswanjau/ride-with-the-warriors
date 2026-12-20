import { useEffect, useRef, useState } from 'react';
import { entriesApi, type SavedRider } from '../../publicApi';
import { useDraft } from '../DraftContext';

/**
 * Puts the account holder's saved rider on an entry that has no riders yet, so nobody ticks
 * themselves. Tried once per visit: taking yourself off keeps you off. A rider who is already
 * entered this year is left out, as the server would refuse them. True until it is settled.
 */
export function useAddMyself(saved: SavedRider[] | null): boolean {
    const { draft, save } = useDraft();
    const tried = useRef(false);
    const [settled, setSettled] = useState(false);

    useEffect(() => {
        if (!saved || !draft || tried.current) return;
        tried.current = true;
        const me = saved.find(p => p.isOwnAccount);
        const add = me && draft.riders.length === 0 && !me.entries.some(e => e.eventYear === draft.eventYear);
        void (add ? save(() => entriesApi.addSavedRider(me.id)) : Promise.resolve()).finally(() => setSettled(true));
    }, [saved, draft, save]);

    return !settled;
}
