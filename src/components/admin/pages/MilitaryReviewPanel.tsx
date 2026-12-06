/**
 * Military entries wait for an admin: a declared rank or service is no longer proof on its own.
 * Lists the year's entries by decision; an admin approves (the entry becomes free and the rider
 * confirms it) or rejects with a note (normal price; the rider sees the note). Viewers only look.
 * Each decision is kept in the entry's change log.
 */
import { useState } from 'react';
import type { MilitaryEntry, MilitaryReviewStatus } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { errorMessage } from '../api/http';
import { useLoad } from '../hooks/useLoad';
import { ErrorBanner, SuccessBanner, TableHead, TableMessage } from '../ui/Feedback';
import { SelectFilter } from '../ui/Filters';
import { cap, formatDate } from '../ui/format';

const COLUMNS = ['Riders', 'Service', 'Circuit', 'Registered', 'Decision'];
const STATUS_OPTIONS: [MilitaryReviewStatus, string][] = [['PENDING', 'Waiting'], ['APPROVED', 'Approved'], ['REJECTED', 'Not accepted']];

const serviceOf = (r: MilitaryEntry['riders'][number]) => [r.service, r.rank, r.serviceNumber, r.unit].filter(Boolean).join(' · ');

function Decide({ entry, onDone, onError }: { entry: MilitaryEntry; onDone: (message: string) => void; onError: (message: string) => void }) {
    const [rejecting, setRejecting] = useState(false);
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);
    const first = entry.riders.at(0);
    const name = `${cap(first?.firstName ?? '')} ${cap(first?.lastName ?? '')}`.trim() || 'this entry';
    // The decision is made through one of the entry's riders; an entry with none has nothing to decide yet.
    if (!first) return <span className="ad-feed-sub">No riders yet</span>;
    const decide = async (decision: 'approve' | 'reject') => {
        setBusy(true);
        try {
            await adminApi.registrations.reviewMilitary(first.id, decision, decision === 'reject' ? note.trim() : undefined);
            onDone(decision === 'approve' ? `${name}: military entry approved.` : `${name}: military entry not accepted.`);
        } catch (e) {
            onError(errorMessage(e, 'Could not save the decision'));
        } finally {
            setBusy(false);
        }
    };
    if (rejecting) {
        return (
            <form onSubmit={e => { e.preventDefault(); void decide('reject'); }} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label className="ad-m-field">
                    <span className="ad-m-label">Why not (the rider sees this)</span>
                    <input className="ad-input" value={note} onChange={e => setNote(e.target.value)} required minLength={3} maxLength={500} aria-label={`Reason for ${name}`} />
                </label>
                <div style={{ display: 'flex', gap: 6 }}>
                    <button className="ad-btn ad-btn-primary" disabled={busy}>Not accepted</button>
                    <button type="button" className="ad-page-btn" onClick={() => setRejecting(false)}>Back</button>
                </div>
            </form>
        );
    }
    return (
        <div className="ad-row-actions">
            <button className="ad-page-btn" disabled={busy} onClick={() => void decide('approve')} aria-label={`Approve ${name}`}>Approve</button>
            <button className="ad-page-btn" disabled={busy} onClick={() => setRejecting(true)} aria-label={`Reject ${name}`}>Reject</button>
        </div>
    );
}

export default function MilitaryReviewPanel({ year, canChange, onChanged }: { year: number | undefined; canChange: boolean; onChanged: () => void }) {
    const [status, setStatus] = useState<MilitaryReviewStatus>('PENDING');
    const [notice, setNotice] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const list = useLoad(() => adminApi.registrations.military(year, status), `${year ?? ''}|${status}`, 'Could not load the military entries');
    const entries = list.data?.entries ?? [];

    return (
        <section className="ad-panel" aria-label="Military entries">
            <div className="ad-panel-head">
                <div className="ad-panel-title">Military entries{status === 'PENDING' && entries.length > 0 ? ` · ${entries.length} waiting` : ''}</div>
                <SelectFilter label="Decision" value={status} onChange={v => setStatus(v as MilitaryReviewStatus)} options={STATUS_OPTIONS} />
            </div>
            {notice && <SuccessBanner message={notice} onClose={() => setNotice(null)} />}
            {(error ?? list.error) && <ErrorBanner message={(error ?? list.error)!} onAction={() => { setError(null); list.reload(); }} />}
            <div className="ad-table-wrap">
                <table className="ad-table">
                    <TableHead columns={COLUMNS} />
                    <tbody>
                        {list.loading && entries.length === 0 ? <TableMessage colSpan={5}>Loading…</TableMessage>
                            : entries.length === 0 ? <TableMessage colSpan={5}>{status === 'PENDING' ? 'No military entries waiting.' : 'None.'}</TableMessage>
                                : entries.map(e => (
                                    <tr key={e.id} className="ad-tr">
                                        <td className="ad-td">
                                            {e.riders.map(r => <div key={r.id} style={{ fontWeight: 700, color: 'var(--ad-t1)' }}>{cap(r.firstName)} {cap(r.lastName)}</div>)}
                                            {e.teamName && <div className="ad-feed-sub">Team: {e.teamName}</div>}
                                        </td>
                                        <td className="ad-td ad-mono" style={{ fontSize: '0.75rem' }}>{e.riders.map(r => <div key={r.id}>{serviceOf(r) || '—'}</div>)}</td>
                                        <td className="ad-td">{e.circuitId.toUpperCase()}</td>
                                        <td className="ad-td ad-mono" style={{ fontSize: '0.72rem' }}>{formatDate(e.createdAt)}</td>
                                        <td className="ad-td">
                                            {e.militaryReview === 'PENDING'
                                                ? (canChange ? <Decide entry={e} onError={setError} onDone={m => { setNotice(m); list.reload(); onChanged(); }} /> : 'Waiting')
                                                : (
                                                    <div className="ad-feed-sub">
                                                        {e.militaryReview === 'APPROVED' ? 'Approved' : 'Not accepted'} by {e.militaryReviewedBy ?? '—'}
                                                        {e.militaryReviewedAt ? ` · ${formatDate(e.militaryReviewedAt)}` : ''}
                                                        {e.militaryReviewNote && <div>“{e.militaryReviewNote}”</div>}
                                                    </div>
                                                )}
                                        </td>
                                    </tr>
                                ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
