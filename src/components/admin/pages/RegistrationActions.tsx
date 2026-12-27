import { useState, type FormEvent, type ReactNode } from 'react';
import { LuArrowRightLeft, LuCircleCheck, LuCircleX, LuPencil, LuReceiptText } from 'react-icons/lu';
import type { AdminRegistration, RiderDetailsEdit } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { errorMessage } from '../api/http';
import { useLoad } from '../hooks/useLoad';
import { ErrorBanner, SuccessBanner } from '../ui/Feedback';
import { cap, dayTime, kes, statusWord } from '../ui/format';

type Panel = 'status' | 'edit' | 'move' | 'cancel' | 'refund' | null;

const STATUSES = ['UNPAID', 'PAID', 'CONFIRMED', 'COMPLEMENTARY', 'CANCELLED'] as const;

const EDIT_FIELDS: { key: keyof RiderDetailsEdit; label: string; type?: string }[] = [
    { key: 'firstName', label: 'First name' },
    { key: 'lastName', label: 'Last name' },
    { key: 'email', label: 'Email', type: 'email' },
    { key: 'phoneNumber', label: 'Phone' },
    { key: 'dob', label: 'Date of birth', type: 'date' },
    { key: 'tshirtSize', label: 'Kit size' },
    { key: 'emergencyContactName', label: 'Emergency contact' },
    { key: 'emergencyPhone', label: 'Emergency phone' },
];

/** The audit log in plain words. The server also logs every request; only a status change has nothing better than that. */
const CHANGES: Record<string, string> = {
    'registration:edit-details': 'Details edited', 'registration:move': 'Moved to another entry', 'registration:cancel': 'Entry cancelled',
    'registration:refund-note': 'Refund note added', 'registration:id-number': 'ID number changed', 'PATCH /api/v1/admin/registrations/:id': 'Status changed',
};
const changeLabel = (action: string) => CHANGES[action] ?? (action.startsWith('registration:') ? cap(action.slice(13).replaceAll('-', ' ')) : null);

function Field({ label, children }: { label: string; children: ReactNode }) {
    return <label className="ad-m-field"><span className="ad-m-label">{label}</span>{children}</label>;
}

/** What an admin can do to a rider, always in sight; the facts (children); then the history. */
export default function RegistrationActions({ reg, onChanged, children }: { reg: AdminRegistration; onChanged: () => void; children: ReactNode }) {
    const history = useLoad(() => adminApi.registrations.history(reg.id), reg.id, 'Could not load the history');
    const [panel, setPanel] = useState<Panel>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [edit, setEdit] = useState<RiderDetailsEdit>(() => Object.fromEntries(EDIT_FIELDS.map(f => [f.key, String(reg[f.key as keyof AdminRegistration] ?? '')])) as RiderDetailsEdit);
    const [reason, setReason] = useState('');
    const [status, setStatus] = useState(reg.status);
    const [target, setTarget] = useState('');
    const [note, setNote] = useState('');
    const [amount, setAmount] = useState('');

    const open = (p: Panel) => { setPanel(panel === p ? null : p); setError(null); setNotice(null); setReason(''); setStatus(reg.status); };
    const run = async (e: FormEvent, action: () => Promise<unknown>, done: string, failure: string) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
            await action();
            setNotice(done);
            setPanel(null);
            setReason('');
            history.reload();
            onChanged();
        } catch (err) {
            setError(errorMessage(err, failure));
        } finally {
            setBusy(false);
        }
    };

    const reasonInput = <Field label="Reason (kept in the audit log)"><input className="ad-input" value={reason} onChange={e => setReason(e.target.value)} required minLength={3} /></Field>;
    const changes = (history.data?.audit ?? []).filter(a => changeLabel(a.action));
    const cancelled = reg.status === 'CANCELLED';

    return (
        <div className="ad-stack">
            {notice && <SuccessBanner message={notice} onClose={() => setNotice(null)} />}
            {error && <ErrorBanner message={error} actionLabel="Close" onAction={() => setError(null)} />}
            <div className="rd-actions">
                <button className="ad-btn ad-btn-primary" aria-expanded={panel === 'edit'} onClick={() => open('edit')}><LuPencil aria-hidden /> Edit rider</button>
                <button className="ad-btn" aria-expanded={panel === 'status'} onClick={() => open('status')}><LuCircleCheck aria-hidden /> Change status</button>
                {!cancelled && <button className="ad-btn" aria-expanded={panel === 'move'} onClick={() => open('move')}><LuArrowRightLeft aria-hidden /> Move to another entry</button>}
                <button className="ad-btn" aria-expanded={panel === 'refund'} onClick={() => open('refund')}><LuReceiptText aria-hidden /> Refund note</button>
                {!cancelled && <button className="ad-btn rd-cancel" aria-expanded={panel === 'cancel'} onClick={() => open('cancel')}><LuCircleX aria-hidden /> Cancel entry</button>}
            </div>

            {panel === 'status' && (
                <form onSubmit={e => run(e, () => adminApi.registrations.setStatus(reg.id, status), 'Status saved.', 'Could not save the status')} className="ov-panel rd-form">
                    <Field label="Status">
                        <select className="ad-select" value={status} onChange={e => setStatus(e.target.value)}>
                            {STATUSES.map(s => <option key={s} value={s}>{statusWord(s)}</option>)}
                        </select>
                    </Field>
                    {reg.type !== 'individual' && <div className="ad-insight">This changes every rider in the {reg.type}.</div>}
                    <div className="rd-form-end"><button className="ad-btn ad-btn-primary" disabled={busy || status === reg.status}>Save status</button><button type="button" className="ad-btn" onClick={() => open(null)}>Close</button></div>
                </form>
            )}

            {panel === 'edit' && (
                <form onSubmit={e => run(e, () => adminApi.registrations.editDetails(reg.id, { ...edit, reason }), 'Rider details saved.', 'Could not save the details')} className="ov-panel rd-form">
                    {EDIT_FIELDS.map(f => (
                        <Field key={f.key} label={f.label}>
                            <input className="ad-input" type={f.type ?? 'text'} value={edit[f.key] ?? ''} onChange={e => setEdit(v => ({ ...v, [f.key]: e.target.value }))} />
                        </Field>
                    ))}
                    {reasonInput}
                    <div className="rd-form-end"><button className="ad-btn ad-btn-primary" disabled={busy}>Save rider</button><button type="button" className="ad-btn" onClick={() => open(null)}>Close</button></div>
                </form>
            )}

            {panel === 'move' && (
                <form onSubmit={e => run(e, () => adminApi.registrations.move(reg.id, target.trim(), reason), 'Rider moved.', 'Could not move the rider')} className="ov-panel rd-form">
                    <div className="ad-insight">Moves this rider into another rider's entry (for example another team). Same circuit, both paid or both unpaid. The rider keeps their bib and amount.</div>
                    <Field label="Reference of a rider in the other entry"><input className="ad-input ad-mono" value={target} onChange={e => setTarget(e.target.value)} required /></Field>
                    {reasonInput}
                    <div className="rd-form-end"><button className="ad-btn ad-btn-primary" disabled={busy}>Move rider</button><button type="button" className="ad-btn" onClick={() => open(null)}>Close</button></div>
                </form>
            )}

            {panel === 'cancel' && (
                <form onSubmit={e => run(e, () => adminApi.registrations.cancel(reg.id, reason), 'Entry cancelled.', 'Could not cancel the entry')} className="ov-panel rd-form">
                    <div className="ad-insight">Cancels the whole entry (every rider in the team or family). Bibs and payments are kept for the records.</div>
                    {reasonInput}
                    <div className="rd-form-end"><button className="ad-btn rd-cancel" disabled={busy}>Cancel entry</button><button type="button" className="ad-btn" onClick={() => open(null)}>Close</button></div>
                </form>
            )}

            {panel === 'refund' && (
                <form onSubmit={e => run(e, () => adminApi.registrations.addRefundNote(reg.id, note.trim(), amount ? Number(amount) : null), 'Refund note saved.', 'Could not save the note')} className="ov-panel rd-form">
                    <Field label="Amount refunded (KES, optional)"><input className="ad-input" type="number" min="0" value={amount} onChange={e => setAmount(e.target.value)} /></Field>
                    <Field label="Note"><textarea className="ad-input" value={note} onChange={e => setNote(e.target.value)} required minLength={3} rows={3} /></Field>
                    <div className="rd-form-end"><button className="ad-btn ad-btn-primary" disabled={busy}>Save note</button><button type="button" className="ad-btn" onClick={() => open(null)}>Close</button></div>
                </form>
            )}

            {children}

            <div className="rd-facts">
                <section className="ov-panel">
                    <h2>Changes</h2>
                    {changes.length === 0 && <p className="ov-none">None yet.</p>}
                    <ul>
                        {changes.map(a => <li key={a.id}><b>{changeLabel(a.action)}</b> by {a.adminEmail}<small>{dayTime(a.createdAt)}</small></li>)}
                    </ul>
                </section>
                <section className="ov-panel">
                    <h2>Refund notes</h2>
                    {(history.data?.notes ?? []).length === 0 && <p className="ov-none">None yet.</p>}
                    <ul>
                        {history.data?.notes.map(n => <li key={n.id}>{n.amountKes != null && <b>{kes(n.amountKes)} </b>}{n.note}<small>{n.adminEmail}, {dayTime(n.createdAt)}</small></li>)}
                    </ul>
                </section>
            </div>
        </div>
    );
}
