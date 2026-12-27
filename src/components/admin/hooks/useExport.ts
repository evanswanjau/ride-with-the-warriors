import { useState } from 'react';
import { saveFile } from '../api/download';
import { errorMessage } from '../api/http';

/** Downloads a list as a file: busy while the server builds it, the error when it fails. */
export function useExport() {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const run = async (load: () => Promise<Blob>, filename: string, onDone: () => void) => {
        setBusy(true);
        setError(null);
        try {
            saveFile(await load(), filename);
            onDone();
        } catch (e) {
            setError(errorMessage(e, 'Export failed'));
        } finally {
            setBusy(false);
        }
    };
    return { busy, error, run, clearError: () => setError(null) };
}
