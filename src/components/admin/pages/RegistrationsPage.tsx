import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { LuDownload, LuSearch } from 'react-icons/lu';
import type { AdminRegistration } from '../../../adminTypes';
import { useCircuitOptions } from '../circuits';
import { adminApi } from '../api/adminApi';
import { errorMessage } from '../api/http';
import { saveFile } from '../api/download';
import { useDebounced } from '../hooks/useDebounced';
import { useLoad } from '../hooks/useLoad';
import Avatar from '../ui/Avatar';
import { ErrorBanner, TableHead, TableMessage } from '../ui/Feedback';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import { StatusPill } from '../ui/StatusPill';
import { cap, circuitShort, dayTime } from '../ui/format';
import { useAdminShell } from '../useAdminShell';
import MilitaryEntriesPanel from './MilitaryEntriesPanel';
import { amountOf } from './registrationFields';

const LIMIT = 25;
const COLUMNS = ['Rider', 'Team', 'Circuit', 'Phone', 'Amount', 'Status', 'Registered', ''];
/** Riders who have a place count as paid: confirmed by hand and free entries too, as on the Overview. */
const HAS_PLACE = ['PAID', 'CONFIRMED', 'COMPLEMENTARY'];
const TABS = [
    { value: '', label: 'All', statuses: [] },
    { value: 'PAID', label: 'Paid', statuses: HAS_PLACE },
    { value: 'UNPAID', label: 'Not paid', statuses: ['UNPAID'] },
    { value: 'CANCELLED', label: 'Cancelled', statuses: ['CANCELLED'] },
];
const KINDS = [['', 'Everyone'], ['military', 'Military'], ['civilian', 'Civilian'], ['COMPLEMENTARY', 'Free entries'], ['CONFIRMED', 'Confirmed by hand']] as const;
const isStatus = (kind: string) => kind === 'COMPLEMENTARY' || kind === 'CONFIRMED';

export default function RegistrationsPage() {
    const circuitOptions = useCircuitOptions();
    const [params, setParams] = useSearchParams();
    const { year } = useAdminShell();
    const navigate = useNavigate();
    const from = useLocation().search;
    // The filters live in the address too, so the Overview can link to a list and Back returns to the same one.
    const [filter, setFilter] = useState({ search: params.get('search') ?? '', circuitId: params.get('circuit') ?? '', status: params.get('status') ?? '', kind: params.get('kind') ?? '' });
    const [page, setPage] = useState(Number(params.get('page')) || 1);
    const [actionError, setActionError] = useState<string | null>(null);
    const search = useDebounced(filter.search);

    const tab = TABS.find(t => t.value === filter.status) ?? TABS[0];
    const query = {
        year, page, limit: LIMIT, circuitId: filter.circuitId, search,
        status: isStatus(filter.kind) ? filter.kind : tab.statuses.join(','),
        isMilitary: filter.kind === 'military' ? 'true' : filter.kind === 'civilian' ? 'false' : '',
    };
    const list = useLoad(() => adminApi.registrations.list(query), JSON.stringify(query), 'Failed to load registrations');
    const rows = list.data?.registrations ?? [];
    const counts = list.data?.counts ?? {};
    const countOf = (statuses: string[]) => (statuses.length ? statuses : Object.keys(counts)).reduce((n, s) => n + (counts[s] ?? 0), 0);
    const pagination = list.data?.pagination;

    const riderPage = (r: AdminRegistration) => `/admin/registrations/${r.id}${year ? `?year=${year}` : ''}`;
    const show = (next: typeof filter, nextPage: number) => {
        setFilter(next);
        setPage(nextPage);
        const values = { ...(year ? { year: String(year) } : {}), search: next.search, circuit: next.circuitId, status: next.status, kind: next.kind, page: nextPage > 1 ? String(nextPage) : '' };
        setParams(Object.entries(values).filter(([, v]) => v), { replace: true });
    };
    const change = (patch: Partial<typeof filter>) => show({ ...filter, ...patch }, 1);
    // "Free entries" and "Confirmed by hand" are paid ones, so they only go with All and Paid.
    const pickTab = (value: string) => change({ status: value, ...(isStatus(filter.kind) && value !== '' && value !== 'PAID' ? { kind: '' } : {}) });
    const pickKind = (kind: string) => change({ kind, ...(isStatus(kind) && !['', 'PAID'].includes(filter.status) ? { status: '' } : {}) });

    const handleExport = async () => {
        try {
            saveFile(await adminApi.exports.registrations(year), `registrations-${year ?? 'all'}.csv`);
        } catch (e) {
            setActionError(errorMessage(e, 'Export failed'));
        }
    };

    const error = actionError ?? list.error;

    return (
        <>
            {error && <ErrorBanner message={error} onAction={() => { setActionError(null); list.reload(); }} />}
            <PageHeader title="Registrations" actions={<button className="ad-btn" onClick={handleExport}><LuDownload aria-hidden /> Export CSV</button>} />

            <div className="ov-panel">
                <div className="rg-find">
                    <div className="ad-search-wrap">
                        <LuSearch className="ad-search-icon" />
                        <input className="ad-input" type="search" aria-label="Search" value={filter.search} onChange={e => change({ search: e.target.value })} placeholder="Name, team, phone or ID" />
                    </div>
                    <select className="ad-select" aria-label="Circuit" value={filter.circuitId} onChange={e => change({ circuitId: e.target.value })}>
                        <option value="">All circuits</option>
                        {circuitOptions.map(([id, title]) => <option key={id} value={id}>{cap(title)}</option>)}
                    </select>
                    <select className="ad-select" aria-label="Riders" value={filter.kind} onChange={e => pickKind(e.target.value)}>
                        {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                </div>
                <div className="rg-tabs" role="group" aria-label="Status">
                    {TABS.map(t => (
                        <button key={t.value} aria-pressed={tab.value === t.value} onClick={() => pickTab(t.value)}>{t.label} <span>{list.data ? countOf(t.statuses).toLocaleString() : ''}</span></button>
                    ))}
                </div>
                <div className={`rg-list${list.loading ? ' is-loading' : ''}`} aria-busy={list.loading}>
                    <table className="ad-table rg-table">
                        <TableHead columns={COLUMNS} />
                        <tbody>
                            {list.loading && rows.length === 0 ? <TableMessage colSpan={8}>Loading…</TableMessage>
                                : rows.length === 0 ? <TableMessage colSpan={8}>No riders match. Try fewer filters or another spelling.</TableMessage>
                                    : rows.map(reg => (
                                        <tr key={reg.id} className="ad-tr" onClick={() => navigate(riderPage(reg), { state: { from } })}>
                                            <td className="ad-td rg-name"><Avatar name={`${reg.firstName} ${reg.lastName}`} /><Link to={riderPage(reg)} state={{ from }} onClick={e => e.stopPropagation()}>{cap(reg.firstName)} {cap(reg.lastName)}</Link>{reg.isMilitary && <small>Military</small>}</td>
                                            <td className="ad-td rg-team">{reg.teamName}</td>
                                            <td className="ad-td rg-circuit">{circuitShort(reg.circuitId)} <small>{reg.category}</small></td>
                                            <td className="ad-td rg-phone">{reg.phoneNumber}</td>
                                            <td className={`ad-td rg-amount${reg.totalAmount ? '' : ' is-none'}`}>{amountOf(reg)}</td>
                                            <td className="ad-td rg-status"><StatusPill status={reg.status} /></td>
                                            <td className="ad-td rg-date">{dayTime(reg.createdAt)}</td>
                                            <td className="ad-td rg-view"><Link className="ad-page-btn" to={riderPage(reg)} state={{ from }} onClick={e => e.stopPropagation()} aria-label={`View ${cap(reg.firstName)} ${cap(reg.lastName)}`}>View</Link></td>
                                        </tr>
                                    ))}
                        </tbody>
                    </table>
                </div>
                <Pagination page={page} pages={pagination?.pages ?? 1} total={pagination?.total ?? 0} limit={LIMIT} onPage={p => show(filter, p)} />
            </div>

            <MilitaryEntriesPanel year={year} />
        </>
    );
}
