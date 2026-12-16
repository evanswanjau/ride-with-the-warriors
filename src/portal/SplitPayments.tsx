import { useState } from 'react';
import { Link } from 'react-router-dom';
import { entriesApi } from '../publicApi';
import type { Entry, Rider } from './types';
import { fmtDate, fmtKes, fullName, isPaid } from './format';
import { StatusChip } from './ui';

/** The captain's list of a team paying rider by rider: who has paid, and paying or reminding the rest. */
export function SplitPayments({ entry, past }: { entry: Entry; past: boolean }) {
    const [busy, setBusy] = useState('');
    const [note, setNote] = useState<{ riderId: string; text: string; link?: string } | null>(null);
    const [error, setError] = useState('');
    const riders = entry.riders.filter(r => r.status !== 'CANCELLED');
    const paid = riders.filter(r => isPaid(r.status)).length;

    const resend = async (r: Rider) => {
        if (!entry.registrationGroupId) return;
        setBusy(r.id);
        setError('');
        setNote(null);
        try {
            const sent = (await entriesApi.shareLinks(entry.registrationGroupId, r.id)).riders[0];
            if (sent?.sentTo.length) setNote({ riderId: r.id, text: `Link sent to ${r.firstName}.` });
            else if (sent) setNote({ riderId: r.id, text: `Share this link with ${r.firstName}:`, link: sent.link });
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not send the link. Try again.');
        } finally {
            setBusy('');
        }
    };

    return (
        <>
            <p className="rp-row-title">{paid} of {riders.length} riders paid</p>
            <ul className="rp-rows" aria-label="Team payments">
                {riders.map(r => (
                    <li key={r.id} className="rp-row">
                        <div className="rp-row-main">
                            <p className="rp-row-title">{fullName(r)}{r.isCaptain ? ' (captain)' : ''}</p>
                            <p className="rp-row-sub">{[r.amountKes != null ? fmtKes(r.amountKes) : null, r.payLinkSentAt && r.status === 'UNPAID' ? `Link sent ${fmtDate(r.payLinkSentAt)}` : null].filter(Boolean).join(' · ')}</p>
                        </div>
                        <StatusChip status={r.status} />
                        {!past && r.status === 'UNPAID' && (
                            <div className="rp-row-full rp-inline">
                                <Link to={`/payment/${r.id}`} className="rp-btn rp-btn--primary" aria-label={`Pay for ${fullName(r)}`}>Pay</Link>
                                <button type="button" className="rp-btn rp-btn--quiet" disabled={busy !== ''} onClick={() => void resend(r)} aria-label={`Send the link to ${fullName(r)} again`}>
                                    {busy === r.id ? 'Sending…' : 'Send link again'}
                                </button>
                            </div>
                        )}
                        {note?.riderId === r.id && (
                            <p className="rp-small rp-muted rp-row-full" role="status" style={{ wordBreak: 'break-word' }}>{note.text}{note.link && <> <a href={note.link}>{note.link}</a></>}</p>
                        )}
                    </li>
                ))}
            </ul>
            {error && <p className="rp-error" role="alert">{error}</p>}
        </>
    );
}
