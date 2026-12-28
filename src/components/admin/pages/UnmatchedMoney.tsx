import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { UnmatchedMoney as Money } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import type { Loaded } from '../hooks/useLoad';
import { searchLink } from '../links';
import type { Back } from '../ui/BackLink';
import { Button } from '../ui/Button';
import ConfirmWindow from '../ui/ConfirmWindow';
import { ErrorBanner } from '../ui/Feedback';
import { dayTime, kes } from '../ui/format';

interface Props {
    list: Loaded<{ unmatched: Money[] }>;
    year: number | undefined;
    state: { back: Back };
    onDone: (message: string) => void;
}

/** M-Pesa money for a reference the site does not know: someone paid, and nothing shows as paid. */
export default function UnmatchedMoney({ list, year, state, onDone }: Props) {
    const [closing, setClosing] = useState<Money | null>(null);
    const rows = list.data?.unmatched ?? [];
    if (list.error) return <ErrorBanner message={list.error} onAction={list.reload} />;
    if (!rows.length) return null;
    return (
        <section className="mn-lost" aria-labelledby="mn-lost">
            <h2 id="mn-lost">Money we cannot place <span>{rows.length.toLocaleString()}</span></h2>
            <p>It came in by M-Pesa, but not for anything on this site. Find who paid, open their page and press Record payment with this code. The line then goes away.</p>
            <ul>
                {rows.map(m => (
                    <li key={m.id}>
                        <b>{m.amountKes == null ? 'Amount not known' : kes(m.amountKes)}</b>
                        <span>{m.receipt ?? 'No M-Pesa code'}</span>
                        <span>{m.phone && <a className="mn-link" href={`tel:${m.phone}`}>{m.phone}</a>}</span>
                        <span>{dayTime(m.createdAt)}</span>
                        <span className="mn-lost-acts">
                            {m.phone && <Link className="ad-link" to={searchLink('registrations', m.phone, year)} state={state}>Find the rider</Link>}
                            <Button aria-label={`Close the money with code ${m.receipt ?? m.reference}`} onClick={() => setClosing(m)}>Close</Button>
                        </span>
                    </li>
                ))}
            </ul>
            {closing && (
                <ConfirmWindow
                    title="Close this line?"
                    body="Do this only when the money is dealt with, for example given back. It pays for nothing on this site."
                    facts={[['Amount', kes(closing.amountKes)], ['M-Pesa code', closing.receipt ?? 'None']]}
                    reason
                    confirmLabel="Close the line"
                    keepLabel="Leave it"
                    onConfirm={note => adminApi.payments.closeUnmatched(closing.id, note)}
                    onDone={() => { setClosing(null); onDone('Line closed.'); }}
                    onClose={() => setClosing(null)}
                />
            )}
        </section>
    );
}
