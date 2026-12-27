import { useCallback, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LuCircleX, LuClock, LuDownload, LuEye, LuPencil, LuSend } from 'react-icons/lu';
import type { AdminRegistration } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { errorMessage } from '../api/http';
import { saveFile } from '../api/download';
import { useLoad } from '../hooks/useLoad';
import { useUrlFilters } from '../hooks/useUrlFilters';
import { hasRole } from '../roles';
import Avatar from '../ui/Avatar';
import BackLink from '../ui/BackLink';
import { Button, ButtonLink, IconButton, IconLink } from '../ui/Button';
import { ErrorBanner, TableMessage } from '../ui/Feedback';
import { circuitShort, dayTime, kes } from '../ui/format';
import Notice from '../ui/Notice';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import SortHead, { type Sort } from '../ui/SortHead';
import { StatusPill } from '../ui/StatusPill';
import { useAdminShell } from '../useAdminShell';
import CancelEntryWindow from './CancelEntryWindow';
import EditRiderWindow from './EditRiderWindow';
import { amountOf, fullName } from './registrationFields';
import { listQuery, messageLink, STATUS_TABS } from './registrationFilters';
import RegistrationTools from './RegistrationTools';

const LIMIT = 25;
const COLUMNS = 8;
const NEWEST: Sort = { by: 'registered', dir: 'desc' };
/** The table's head sorts on a wide screen; a phone has this list. */
const SORTS = [['registered desc', 'Newest first'], ['registered asc', 'Oldest first'], ['name asc', 'Name'], ['amount desc', 'Highest amount']] as const;

export default function RegistrationsPage() {
    const { admin, year } = useAdminShell();
    const navigate = useNavigate();
    const url = useUrlFilters();
    // The rider's page takes this along, so going back lands on the same list.
    const here = useLocation();
    const state = { from: here.search, back: { to: `/admin/registrations${here.search}`, label: 'registrations', state: here.state } };
    const [acting, setActing] = useState<{ kind: 'edit' | 'cancel'; reg: AdminRegistration } | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [exportError, setExportError] = useState<string | null>(null);
    const [exporting, setExporting] = useState(false);
    const canChange = hasRole(admin, 'admin');

    const page = Math.max(1, Number(url.get('page')) || 1);
    const sort: Sort = url.get('sort') ? { by: url.get('sort'), dir: url.get('dir') === 'desc' ? 'desc' : 'asc' } : NEWEST;
    const filters = listQuery(url, year);
    const query = { ...filters, page, limit: LIMIT, sort: sort.by, dir: sort.dir };
    const list = useLoad(() => adminApi.registrations.list(query), JSON.stringify(query), 'Failed to load registrations');
    const options = useLoad(() => adminApi.registrations.options(filters), JSON.stringify(filters), 'Failed to count the filters');

    const rows = list.data?.registrations ?? [];
    const counts = list.data?.counts ?? {};
    const totals = list.data?.totals;
    const countOf = (statuses: string[]) => (statuses.length ? statuses : Object.keys(counts)).reduce((n, s) => n + (counts[s] ?? 0), 0);
    const late = !!url.get('late');

    const riderPage = (r: AdminRegistration) => `/admin/registrations/${r.id}${year ? `?year=${year}` : ''}`;
    const onSort = (s: Sort) => url.set(s.by === NEWEST.by && s.dir === NEWEST.dir ? { sort: '', dir: '' } : { sort: s.by, dir: s.dir });
    const closeNotice = useCallback(() => setNotice(null), []);
    const done = (message: string) => { setActing(null); setNotice(message); list.reload(); options.reload(); };

    const handleExport = async () => {
        setExporting(true);
        setExportError(null);
        try {
            saveFile(await adminApi.exports.registrations({ ...filters, ...(url.get('sort') ? { sort: sort.by, dir: sort.dir } : {}) }), `registrations-${year ?? 'all'}.csv`);
            if (totals) setNotice(`${totals.riders.toLocaleString()} ${totals.riders === 1 ? 'rider' : 'riders'} exported.`);
        } catch (e) {
            setExportError(errorMessage(e, 'Export failed'));
        } finally {
            setExporting(false);
        }
    };

    return (
        <>
            {list.error && <ErrorBanner message={list.error} onAction={list.reload} />}
            {exportError && <ErrorBanner message={exportError} actionLabel="Close" onAction={() => setExportError(null)} />}
            <BackLink />
            <PageHeader title="Registrations" actions={(
                <div className="rg-head-acts">
                    {hasRole(admin, 'super_admin') && !!totals?.riders && <ButtonLink to={messageLink(state.from)} state={state}><LuSend aria-hidden /> Message these riders</ButtonLink>}
                    <Button onClick={handleExport} disabled={exporting} title="Downloads the riders in the list below"><LuDownload aria-hidden /> Export</Button>
                </div>
            )} />

            <div className="ov-panel">
                <div className="rg-tabs" role="group" aria-label="Status">
                    {STATUS_TABS.map(t => (
                        <button key={t.value} type="button" aria-pressed={!late && url.get('status') === t.value} onClick={() => url.set({ status: t.value, late: '' })}>{t.label} <span>{list.data ? countOf(t.statuses).toLocaleString() : ''}</span></button>
                    ))}
                    <button type="button" className="rg-late" aria-pressed={late} onClick={() => url.set({ late: late ? '' : '1', status: '' })}><LuClock aria-hidden />Not paid for over 7 days <span>{list.data?.lateCount?.toLocaleString() ?? ''}</span></button>
                </div>
                <RegistrationTools url={url} counts={options.data?.options ?? null} />
                <div className="rg-sum">
                    <p aria-live="polite">
                        {totals && <span><b>{totals.riders.toLocaleString()}</b> {totals.riders === 1 ? 'rider' : 'riders'}</span>}
                        {!!totals?.paidKes && <span><b>{kes(totals.paidKes)}</b> paid</span>}
                        {!!totals?.unpaidKes && <span><b>{kes(totals.unpaidKes)}</b> not paid yet</span>}
                    </p>
                    <select className="ui-in rg-sort" aria-label="Sort by" value={`${sort.by} ${sort.dir}`} onChange={e => { const [by, dir] = e.target.value.split(' '); onSort({ by, dir: dir as Sort['dir'] }); }}>
                        {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                        {!SORTS.some(([v]) => v === `${sort.by} ${sort.dir}`) && <option value={`${sort.by} ${sort.dir}`}>{sort.by === 'name' ? 'Name, Z to A' : 'Lowest amount'}</option>}
                    </select>
                </div>
                <div className={`rg-list${list.loading ? ' is-loading' : ''}`} aria-busy={list.loading}>
                    <table className="ad-table rg-table">
                        <thead>
                            <tr>
                                <SortHead label="Rider" by="name" sort={sort} onSort={onSort} />
                                <th className="ad-th">Team</th>
                                <th className="ad-th">Circuit</th>
                                <th className="ad-th">Phone</th>
                                <SortHead label="Amount" by="amount" first="desc" sort={sort} onSort={onSort} />
                                <th className="ad-th">Status</th>
                                <SortHead label="Registered" by="registered" first="desc" sort={sort} onSort={onSort} />
                                <th className="ad-th" aria-label="Actions" />
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 && (list.loading || !list.data
                                ? <TableMessage colSpan={COLUMNS}>{list.error ? 'The list could not be loaded.' : 'Loading…'}</TableMessage>
                                : <TableMessage colSpan={COLUMNS}>No riders match. Try fewer filters or another spelling.</TableMessage>)}
                            {rows.map(reg => (
                                <tr key={reg.id} className="ad-tr" onClick={() => navigate(riderPage(reg), { state })}>
                                    <td className="ad-td rg-name"><Avatar name={fullName(reg)} /><Link to={riderPage(reg)} state={state} onClick={e => e.stopPropagation()}>{fullName(reg)}</Link>{reg.isMilitary && <small>Military</small>}</td>
                                    <td className="ad-td rg-team" title={reg.teamName ?? undefined}>{reg.teamName}</td>
                                    <td className="ad-td rg-circuit">{circuitShort(reg.circuitId)} <small>{reg.category}</small></td>
                                    <td className="ad-td rg-phone">{reg.phoneNumber}</td>
                                    <td className={`ad-td rg-amount${reg.totalAmount ? '' : ' is-none'}`}>{amountOf(reg)}</td>
                                    <td className="ad-td rg-status"><StatusPill status={reg.status} /></td>
                                    <td className="ad-td rg-date">{dayTime(reg.createdAt)}</td>
                                    <td className="ad-td rg-acts" onClick={e => e.stopPropagation()}>
                                        <span className="ui-icons">
                                            <IconLink label={`View ${fullName(reg)}`} tip="View" to={riderPage(reg)} state={state}><LuEye aria-hidden /></IconLink>
                                            {canChange && <IconButton label={`Edit ${fullName(reg)}`} tip="Edit" onClick={() => setActing({ kind: 'edit', reg })}><LuPencil aria-hidden /></IconButton>}
                                            {canChange && (reg.status === 'CANCELLED' ? <span className="ui-icon-gap" /> : <IconButton label={`Cancel entry of ${fullName(reg)}`} tip="Cancel entry" danger onClick={() => setActing({ kind: 'cancel', reg })}><LuCircleX aria-hidden /></IconButton>)}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <Pagination page={page} pages={list.data?.pagination?.pages ?? 1} total={list.data?.pagination?.total ?? 0} limit={LIMIT} onPage={p => url.set({ page: p > 1 ? String(p) : '' })} />
            </div>

            {acting?.kind === 'edit' && <EditRiderWindow reg={acting.reg} onClose={() => setActing(null)} onDone={done} />}
            {acting?.kind === 'cancel' && <CancelEntryWindow reg={acting.reg} onClose={() => setActing(null)} onDone={done} />}
            <Notice message={notice} onClose={closeNotice} />
        </>
    );
}
