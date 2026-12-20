import { useEffect, useState } from 'react';
import { meApi, type SavedRider } from '../../publicApi';

/** The account's saved riders ("My riders"), the account holder first; null while they load. */
export function useSavedRiders(): SavedRider[] | null {
    const [riders, setRiders] = useState<SavedRider[] | null>(null);
    useEffect(() => {
        let live = true;
        meApi.savedRiders()
            .then(r => { if (live) setRiders(r.riders.filter(p => !p.archived).sort((a, b) => Number(b.isOwnAccount) - Number(a.isOwnAccount))); })
            .catch(() => { if (live) setRiders([]); });
        return () => { live = false; };
    }, []);
    return riders;
}
