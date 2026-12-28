import { useCallback, useState } from 'react';
import { LuBike, LuEye, LuPencil, LuRefreshCw, LuUndo2, LuWallet } from 'react-icons/lu';
import { useLocation } from 'react-router-dom';
import type { AdminBikeHire, BikeHireStatus } from '../../../adminTypes';
import { can, canChange as mayChange } from '../access';
import { adminApi } from '../api/adminApi';
import { errorMessage } from '../api/http';
import { useLoad } from '../hooks/useLoad';
import { useUrlFilters } from '../hooks/useUrlFilters';
import { inYear, searchLink } from '../links';
import BackLink from '../ui/BackLink';
import { Button, IconButton, IconLink } from '../ui/Button';
import { ErrorBanner, TableMessage } from '../ui/Feedback';
import { dayTime, kes } from '../ui/format';
import Notice from '../ui/Notice';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import SearchBox from '../ui/SearchBox';
import { StatusPill } from '../ui/StatusPill';
import Tabs from '../ui/Tabs';
import { useAdminShell } from '../useAdminShell';
import { ChangeHireWindow, HandOverUnpaidWindow } from './BikeHireWindows';
import { HIRE_WORDS } from './bikeHireWords';
import { pageNumber } from './moneyFilters';
import RecordPaymentWindow from './RecordPaymentWindow';
import { fullName } from './registrationFields';
import { HAS_PLACE } from './registrationFilters';
import Link from '../ui/Link';

const LIMIT = 25;
const TABS: { value: BikeHireStatus | ''; label: string }[] = [
    { value: '', label: 'All' },
    { value: 'PENDING', label: 'Not paid' },
    { value: 'PAID', label: 'Paid, to hand over' },
    { value: 'COLLECTED', label: 'Collected, to come back' },
    { value: 'RETURNED', label: 'Returned' },
];

type Acting = { kind: 'paid' | 'unpaidRider' | 'change'; hire: AdminBikeHire };

export default function BikeHiresPage() {
    const { admin, year } = useAdminShell();
    const canChange = mayChange(admin, 'bikes');
    const seesMoney = can(admin, 'money');
    const seesRider = can(admin, 'registrations');
    const columns = 5 + Number(seesMoney) + Number(seesRider);
    const url = useUrlFilters();
    const here = useLocation();
    const state = { back: { to: `/admin/bike-hires${here.search}`, label: 'bike hires', state: here.state } };
    const [acting, setActing] = useState<Acting | null>(null);
    /** The hire being saved from its row. */
    const [saving, setSaving] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const closeNotice = useCallback(() => setNotice(null), []);

    const status = url.get('status').toUpperCase();
    const page = pageNumber(url);
    const query = { year, search: url.get('search').trim(), status, page, limit: LIMIT };
    const list = useLoad(() => adminApi.bikeHires.list(query), JSON.stringify(query), 'Failed to load the bike hires');

    const hires = list.data?.hires ?? [];
    const counts = list.data?.counts;
    const total = list.data?.pagination.total ?? 0;
    const close = () => setActing(null);
    const done = (message: string) => { close(); setNotice(message); list.reload(); };

    /** Handing over and taking back happen at the desk, so they save at once; "Change status" puts a mistake right. */
    const move = async (hire: AdminBikeHire, to: BikeHireStatus, message: string) => {
        setSaving(hire.id);
        setError(null);
        try {
            await adminApi.bikeHires.setStatus(hire.id, to);
            done(message);
        } catch (e) {
            setError(errorMessage(e, 'Could not save. Please try again.'));
        } finally {
            setSaving(null);
        }
    };

    const nextStep = (h: AdminBikeHire) => {
        const name = fullName(h.registration);
        // While the list reloads its rows may move, so a second click must not land on another rider.
        const disabled = saving !== null || list.loading;
        // With an unpaid entry the bike is paid together with it, on the rider's page.
        if (h.status === 'PENDING' && !seesMoney) return <small className="mn-sub bh-unpaid">Not paid. Send them to someone with Money.</small>;
        if (h.status === 'PENDING') return HAS_PLACE.includes(h.registration.status) ? <Button disabled={disabled} aria-label={`Record the hire payment of ${name}`} onClick={() => setActing({ kind: 'paid', hire: h })}><LuWallet aria-hidden /> Record payment</Button> : null;
        if (h.status === 'PAID') {
            const handOver = () => (HAS_PLACE.includes(h.registration.status) ? move(h, 'COLLECTED', `Bike handed over to ${name}.`) : setActing({ kind: 'unpaidRider', hire: h }));
            return <Button disabled={disabled} aria-label={`Hand over the bike to ${name}`} onClick={handOver}><LuBike aria-hidden /> {saving === h.id ? 'Saving…' : 'Hand over'}</Button>;
        }
        if (h.status === 'COLLECTED') return <Button disabled={disabled} aria-label={`Bike of ${name} returned`} onClick={() => move(h, 'RETURNED', `Bike of ${name} returned.`)}><LuUndo2 aria-hidden /> {saving === h.id ? 'Saving…' : 'Returned'}</Button>;
        return null;
    };

    return (
        <>
            {list.error && <ErrorBanner message={list.error} onAction={list.reload} />}
            {error && <ErrorBanner message={error} actionLabel="Close" onAction={() => setError(null)} />}
            <BackLink />
            <PageHeader title="Bike hires" actions={<Button disabled={list.loading} onClick={list.reload}><LuRefreshCw aria-hidden /> Refresh</Button>} />

            <div className="ov-panel">
                <Tabs label="Status" value={status} onPick={v => url.set({ status: v })} tabs={TABS.map(t => ({
                    ...t, count: counts && (t.value ? counts[t.value] ?? 0 : Object.values(counts).reduce((n, c) => n + c, 0)),
                }))} />
                <div className="ui-tools rg-tools">
                    <SearchBox value={url.get('search')} onSearch={search => url.set({ search })} placeholder="Search name, phone, bib or team" />
                    {url.get('search') && <button type="button" className="ui-clear" onClick={() => url.set({ search: '' })}>Clear all</button>}
                </div>
                <div className="rg-sum">
                    <p aria-live="polite">{list.data && <span><b>{total.toLocaleString()}</b> {total === 1 ? 'bike hire' : 'bike hires'}</span>}</p>
                </div>
                <div className={`rg-list${list.loading ? ' is-loading' : ''}`} aria-busy={list.loading}>
                    <table className="ad-table mn-table">
                        <thead>
                            <tr>
                                <th className="ad-th">Rider</th>
                                <th className="ad-th">Bib</th>
                                {seesRider && <th className="ad-th mn-mail">Email</th>}
                                {seesMoney && <th className="ad-th mn-amount">Amount</th>}
                                <th className="ad-th">Status</th>
                                <th className="ad-th">Asked for</th>
                                <th className="ad-th" aria-label="Actions" />
                            </tr>
                        </thead>
                        <tbody>
                            {hires.length === 0 && (
                                <TableMessage colSpan={columns}>
                                    {list.error ? 'The list could not be loaded.' : list.loading || !list.data ? 'Loading…' : 'No bike hires match. Try another tab or spelling.'}
                                </TableMessage>
                            )}
                            {hires.map(h => {
                                const r = h.registration;
                                const name = fullName(r);
                                const riderPage = inYear(`/admin/registrations/${h.registrationId}`, year);
                                return (
                                    <tr key={h.id} className="ad-tr">
                                        <td className="ad-td mn-who">
                                            <Link className="mn-name" title={name} to={riderPage} state={state}>{name}</Link>
                                            {r.phoneNumber && <a className="mn-sub" href={`tel:${r.phoneNumber}`}>{r.phoneNumber}</a>}
                                        </td>
                                        <td className="ad-td mn-for">{r.bibNumber ? <Link className="mn-link ad-bib-no" to={searchLink('bibs', r.bibNumber, year)} state={state}>{r.bibNumber}</Link> : 'No bib yet'}</td>
                                        {seesRider && <td className="ad-td mn-mail" title={r.email ?? undefined}>{r.email && <a className="mn-link" href={`mailto:${r.email}`}>{r.email}</a>}</td>}
                                        {seesMoney && <td className="ad-td mn-amount">{h.hasPayment ? <Link className="mn-link" title="See the payment" to={`${searchLink('payments', h.registrationId, year)}&purpose=bike`} state={state}>{kes(h.amount)}</Link> : kes(h.amount)}</td>}
                                        <td className="ad-td mn-status">
                                            <StatusPill status={h.status} word={HIRE_WORDS[h.status]} />
                                            {!HAS_PLACE.includes(r.status) && <span className="mn-sub">{r.status === 'CANCELLED' ? 'Entry cancelled' : 'Entry not paid'}</span>}
                                        </td>
                                        <td className="ad-td mn-date">{dayTime(h.createdAt)}</td>
                                        <td className="ad-td mn-acts">
                                            <span className="bh-acts">
                                                {canChange && nextStep(h)}
                                                <span className="ui-icons">
                                                    <IconLink label={`View ${name}`} tip="View rider" to={riderPage} state={state}><LuEye aria-hidden /></IconLink>
                                                    {canChange && (seesMoney || h.status !== 'PENDING') && <IconButton label={`Change the hire status of ${name}`} tip="Change status" onClick={() => setActing({ kind: 'change', hire: h })}><LuPencil aria-hidden /></IconButton>}
                                                </span>
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <Pagination page={page} pages={list.data?.pagination.pages ?? 1} total={total} limit={LIMIT} onPage={p => url.set({ page: p > 1 ? String(p) : '' })} />
            </div>

            {acting?.kind === 'paid' && <RecordPaymentWindow name={fullName(acting.hire.registration)} what="hire bike" item={{ bikeHireId: acting.hire.id }} due={acting.hire.amount} onClose={close} onDone={done} />}
            {acting?.kind === 'unpaidRider' && <HandOverUnpaidWindow hire={acting.hire} onClose={close} onDone={done} />}
            {acting?.kind === 'change' && <ChangeHireWindow hire={acting.hire} money={seesMoney} onClose={close} onDone={done} />}
            <Notice message={notice} onClose={closeNotice} />
        </>
    );
}
