import { useCallback, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { LuArrowRightLeft, LuCircleCheck, LuCircleX, LuPencil, LuReceiptText, LuUserMinus, LuWallet } from 'react-icons/lu';
import { can, canChange as mayChange } from '../access';
import { adminApi } from '../api/adminApi';
import { useLoad } from '../hooks/useLoad';
import { searchLink } from '../links';
import Avatar from '../ui/Avatar';
import BackLink, { type Back } from '../ui/BackLink';
import { Button } from '../ui/Button';
import { ErrorBanner } from '../ui/Feedback';
import { dayTime, kes } from '../ui/format';
import Notice from '../ui/Notice';
import { StatusPill } from '../ui/StatusPill';
import { useAdminShell } from '../useAdminShell';
import CancelEntryWindow from './CancelEntryWindow';
import CancelRiderWindow from './CancelRiderWindow';
import EditRiderWindow from './EditRiderWindow';
import { RecordEntryPayment } from './RecordItemPayment';
import { amountOf, fullName, riderFacts, roleInEntry } from './registrationFields';
import { changeLines } from './riderChanges';
import { MoveRiderWindow, RefundNoteWindow, StatusWindow } from './RiderWindows';
import Link from '../ui/Link';

type Open = 'pay' | 'edit' | 'status' | 'move' | 'refund' | 'cancel' | 'cancelRider' | null;
/** Where the page was opened from: the Registrations list's filters, or another page with its name. */
type From = { from?: string; back?: Back } | null;

/** One rider on a page of their own: what an admin can do, who they are and ride with, and what was changed. */
export default function RiderPage() {
    const { id = '' } = useParams();
    const { admin, year } = useAdminShell();
    const state = useLocation().state as From;
    const yearSearch = year ? `?year=${year}` : '';
    const usual = { to: `/admin/registrations${state?.from ?? yearSearch}`, label: 'registrations' };
    const loaded = useLoad(() => adminApi.registrations.one(id), id, 'Failed to load the rider');
    const history = useLoad(() => adminApi.registrations.history(id), id, 'Could not load the changes');
    const navigate = useNavigate();
    const [open, setOpen] = useState<Open>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const closeNotice = useCallback(() => setNotice(null), []);

    // While another rider loads, the last one is not shown under the new address.
    const data = loaded.data?.registration.id === id ? loaded.data : null;
    const reg = data?.registration;
    const close = () => setOpen(null);
    const done = (message: string) => { close(); setNotice(message); loaded.reload(); history.reload(); };

    if (!data || !reg) {
        return (
            <div className="rd-head">
                <BackLink usual={usual} />
                {loaded.error ? <ErrorBanner message={loaded.error} onAction={loaded.reload} /> : <p className="ov-none">Loading…</p>}
            </div>
        );
    }

    const { entry } = data;
    const cancelled = reg.status === 'CANCELLED';
    const others = entry.riders.length > 1;
    const going = entry.riders.filter(r => r.status !== 'CANCELLED').length;
    const canChange = mayChange(admin, 'registrations');
    const seesMoney = can(admin, 'money');
    const payments = data.payments ?? [];
    const lines = history.data ? changeLines(history.data.audit) : [];
    const nameOf = (riderId: string | null) => { const r = entry.riders.find(x => x.id === riderId); return r && r.id !== reg.id ? fullName(r) : null; };
    // The page a link opens can come back to this rider.
    const here = { back: { to: `/admin/registrations/${reg.id}${yearSearch}`, label: fullName(reg), state } };
    /** A rider taken off an unfinished entry has no page any more: go on to one who is still on it. */
    const riderCancelled = (message: string, removed: boolean) => {
        const next = entry.riders.find(r => r.id !== reg.id && r.status !== 'CANCELLED');
        if (!removed) return done(message);
        close();
        setNotice(message);
        navigate(next ? `/admin/registrations/${next.id}${yearSearch}` : usual.to, { replace: true, state });
    };
    const windows = { reg, entry, onClose: close, onDone: done };

    return (
        <>
            {loaded.error && <ErrorBanner message={loaded.error} onAction={loaded.reload} />}
            <div className="rd-head">
                <BackLink usual={usual} />
                <div className="rd-name">
                    <Avatar name={fullName(reg)} />
                    <div>
                        <h1 className="ad-page-title">{fullName(reg)}</h1>
                        <p><StatusPill status={reg.status} /> {seesMoney && <span>{amountOf(reg)}</span>} <span>Registered {dayTime(reg.createdAt)}</span></p>
                    </div>
                </div>
            </div>
            {canChange && (
                <div className="rd-actions">
                    <Button kind="main" onClick={() => setOpen('edit')}><LuPencil aria-hidden /> Edit rider</Button>
                    {seesMoney && reg.status === 'UNPAID' && <Button onClick={() => setOpen('pay')}><LuWallet aria-hidden /> Record payment</Button>}
                    {seesMoney && <Button onClick={() => setOpen('status')}><LuCircleCheck aria-hidden /> Change status</Button>}
                    {!cancelled && others && <Button onClick={() => setOpen('move')}><LuArrowRightLeft aria-hidden /> Move to another {entry.type}</Button>}
                    {seesMoney && <Button onClick={() => setOpen('refund')}><LuReceiptText aria-hidden /> Refund note</Button>}
                    {!cancelled && going > 1 && <Button kind="danger-line" onClick={() => setOpen('cancelRider')}><LuUserMinus aria-hidden /> Cancel this rider</Button>}
                    {!cancelled && <Button kind="danger-line" onClick={() => setOpen('cancel')}><LuCircleX aria-hidden /> {going > 1 ? `Cancel all ${going} riders` : 'Cancel entry'}</Button>}
                </div>
            )}

            <div className="rd-facts">
                {riderFacts(data, yearSearch).map(({ title, fields }) => (
                    <section key={title} className="ov-panel">
                        <h2>{title}</h2>
                        <dl>{fields.map(f => <div key={f.label}><dt>{f.label}</dt><dd>{f.to ? <Link className="ad-link" to={f.to} state={here}>{f.val}</Link> : f.href ? <a className="ad-link" href={f.href}>{f.val}</a> : f.val}</dd></div>)}</dl>
                    </section>
                ))}
                {others && (
                    <section className="ov-panel">
                        <h2>{entry.teamName ?? (entry.type === 'family' ? 'Family' : 'Same entry')}, {entry.riders.length} riders</h2>
                        <ul className="ui-people">
                            {entry.riders.map(r => (
                                <li key={r.id}>
                                    <Avatar name={fullName(r)} />
                                    {r.id === reg.id ? <b aria-current="page">{fullName(r)}</b> : <Link to={`/admin/registrations/${r.id}${yearSearch}`} state={state}>{fullName(r)}</Link>}
                                    <span>{r.status !== reg.status ? <StatusPill status={r.status} /> : roleInEntry(r)}</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>

            <div className="rd-facts rd-past">
                {seesMoney && <section className="ov-panel">
                    <h2>{others ? `Payments of the ${entry.type === 'individual' ? 'entry' : entry.type}` : 'Payments'}</h2>
                    {payments.length === 0 && <p className="ov-none">None yet.</p>}
                    <ul>
                        {payments.map(p => (
                            <li key={p.id}>
                                <p className="rd-pay"><Link className="ad-link" to={searchLink('payments', p.mpesaReceiptNumber || p.id, year)} state={here}>{kes(p.amountKes)}</Link><StatusPill status={p.state ?? 'PENDING'} /></p>
                                <small>{[p.paidFor === 'bike' && 'Hire bike', nameOf(p.riderId) && `For ${nameOf(p.riderId)}`, p.mpesaReceiptNumber, dayTime(p.createdAt)].filter(Boolean).join(', ')}</small>
                            </li>
                        ))}
                    </ul>
                </section>}
                <section className="ov-panel">
                    <h2>Changes</h2>
                    {history.error ? <ErrorBanner message={history.error} onAction={history.reload} /> : lines.length === 0 && <p className="ov-none">{history.data ? 'None yet.' : 'Loading…'}</p>}
                    <ul>
                        {lines.map(l => (
                            <li key={l.id}>
                                {l.what.map(w => <b key={w}>{nameOf(l.riderId) && `${nameOf(l.riderId)}: `}{w}</b>)}
                                {l.reason && <small>Reason: {l.reason}</small>}
                                <small>{l.by}, {dayTime(l.at)}</small>
                            </li>
                        ))}
                    </ul>
                </section>
                {seesMoney && <section className="ov-panel">
                    <h2>Refund notes</h2>
                    {!history.data?.notes.length && <p className="ov-none">{history.data || history.error ? 'None yet.' : 'Loading…'}</p>}
                    <ul>
                        {history.data?.notes.map(n => <li key={n.id}><b>{n.amountKes != null && `${kes(n.amountKes)}. `}{n.note}</b><small>{n.adminEmail}, {dayTime(n.createdAt)}</small></li>)}
                    </ul>
                </section>}
            </div>

            {open === 'edit' && <EditRiderWindow reg={reg} onClose={close} onDone={done} />}
            {open === 'cancelRider' && <CancelRiderWindow reg={reg} others={going - 1} onClose={close} onDone={riderCancelled} />}
            {open === 'cancel' && <CancelEntryWindow reg={reg} onClose={close} onDone={done} />}
            {open === 'pay' && <RecordEntryPayment {...windows} />}
            {open === 'status' && <StatusWindow {...windows} />}
            {open === 'move' && <MoveRiderWindow {...windows} />}
            {open === 'refund' && <RefundNoteWindow reg={reg} onClose={close} onDone={done} />}
            <Notice message={notice} onClose={closeNotice} />
        </>
    );
}
