import { useState } from 'react';
import { entriesApi } from '../../publicApi';

/** "Pay later": the server sends a short link (SMS, email) that opens /pay/<token> without logging in. */
export function PayLater({ entryId }: { entryId: string }) {
    const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
    const [link, setLink] = useState('');
    const [error, setError] = useState('');

    const send = async () => {
        setState('busy');
        setError('');
        try {
            const r = await entriesApi.payLink(entryId);
            setLink(r.link);
            setState('sent');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not send the link. Try again.');
            setState('idle');
        }
    };

    if (state === 'sent') {
        return (
            <p className="py-input-hint" role="status">
                We sent you a link to pay later. You can also share it: <a href={link} className="py-back-link" style={{ wordBreak: 'break-all' }}>{link}</a>
            </p>
        );
    }
    return (
        <div>
            <button type="button" className="py-retry-btn" onClick={() => void send()} disabled={state === 'busy'}>
                {state === 'busy' ? 'Sending…' : 'Pay later: send me a payment link'}
            </button>
            {error && <p className="py-input-hint" role="alert">{error}</p>}
        </div>
    );
}
