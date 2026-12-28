import { useState } from 'react';
import { errorMessage } from '../api/http';

/** Runs a window's action: busy while it saves, the error when it fails, `onDone` when it worked. */
export function useSave(failure: string) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const save = async (action: () => Promise<unknown>, onDone: () => void) => {
        setBusy(true);
        setError(null);
        try {
            await action();
        } catch (e) {
            setError(errorMessage(e, failure));
            setBusy(false);
            return;
        }
        onDone();
    };
    return { busy, error, save };
}
