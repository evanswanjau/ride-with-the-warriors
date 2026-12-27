import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AiOutlineSearch } from 'react-icons/ai';
import type { AdminRegistration } from '../../../adminTypes';
import { useCircuitOptions } from '../circuits';
import { adminApi } from '../api/adminApi';
import { errorMessage } from '../api/http';
import { saveFile } from '../api/download';
import { useDebounced } from '../hooks/useDebounced';
import { useLoad } from '../hooks/useLoad';
import { usePricingCategories } from '../hooks/usePricingCategories';
import Bib from '../ui/Bib';
import { ErrorBanner, TableHead, TableMessage } from '../ui/Feedback';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import { StatusPill } from '../ui/StatusPill';
import { cap, circuitShort, dayTime, kes } from '../ui/format';
import { useAdminShell } from '../useAdminShell';
import MilitaryEntriesPanel from './MilitaryEntriesPanel';
import RiderDrawer from './RiderDrawer';
import { hasRole } from '../roles';

const LIMIT = 25;
const COLUMNS = ['Bib', 'Rider', 'Team', 'Circuit', 'Phone', 'Amount', 'Status', 'Registered'];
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

/** The captain or parent carries the entry's price; the others show why theirs is empty. */
function amountOf(r: AdminRegistration): string {
    if (r.status === 'COMPLEMENTARY') return 'Free';
    if (!r.totalAmount && r.type === 'team') return 'In team price';
    if (!r.totalAmount && r.type === 'family') return 'In family price';
    return kes(r.totalAmount);
}

export default function RegistrationsPage() {
    const circuitOptions = useCircuitOptions();
    const [params, setParams] = useSearchParams();
    const { admin, year } = useAdminShell();
    const { categories } = usePricingCategories(year);
    // The Overview opens this page with ?status=UNPAID, or with ?rider=<id> to show one rider.
    const riderId = params.get('rider');
    const [filter, setFilter] = useState({ search: '', circuitId: '', status: params.get('status') ?? '', kind: '' });
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<AdminRegistration | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const search = useDebounced(filter.search);

    const tab = TABS.find(t => t.value === filter.status) ?? TABS[0];
    const query = {
        year, page, limit: LIMIT, circuitId: filter.circuitId, search,
        status: isStatus(filter.kind) ? filter.kind : tab.statuses.join(','),
        isMilitary: filter.kind === 'military' ? 'true' : filter.kind === 'civilian' ? 'false' : '',
    };
    const list = useLoad(() => adminApi.registrations.list(query), JSON.stringify(query), 'Failed to load registrations');
    const linked = useLoad(() => (riderId ? adminApi.registrations.list({ search: riderId, limit: 1 }) : Promise.resolve(null)), `rider|${riderId ?? ''}`, 'Failed to load the rider');
    const rows = list.data?.registrations ?? [];
    const counts = list.data?.counts ?? {};
    const countOf = (statuses: string[]) => (statuses.length ? statuses : Object.keys(counts)).reduce((n, s) => n + (counts[s] ?? 0), 0);
    const colorOf = (r: AdminRegistration) => categories.find(c => c.circuitId === r.circuitId && c.categoryName === r.category)?.hexColor;
    const pagination = list.data?.pagination;

    const change = (patch: Partial<typeof filter>) => { setFilter(f => ({ ...f, ...patch })); setPage(1); };
    // "Free entries" and "Confirmed by hand" are paid ones, so they only go with All and Paid.
    const pickTab = (value: string) => change({ status: value, ...(isStatus(filter.kind) && value !== '' && value !== 'PAID' ? { kind: '' } : {}) });
    const pickKind = (kind: string) => change({ kind, ...(isStatus(kind) && !['', 'PAID'].includes(filter.status) ? { status: '' } : {}) });

    const close = () => {
        setSelected(null);
        if (riderId) setParams(p => { const next = new URLSearchParams(p); next.delete('rider'); return next; }, { replace: true });
    };
    const reloadAll = () => { list.reload(); if (riderId) linked.reload(); };

    const handleExport = async () => {
        try {
            saveFile(await adminApi.exports.registrations(year), `registrations-${year ?? 'all'}.csv`);
        } catch (e) {
            setActionError(errorMessage(e, 'Export failed'));
        }
    };

    // The open rider shows the row as last loaded, so an edit shows at once.
    const fromLink = linked.data?.registrations[0] ?? null;
    const shown = selected ? rows.find(r => r.id === selected.id) ?? selected : riderId ? fromLink : null;
    const error = actionError ?? list.error ?? linked.error;

    return (
        <>
            {error && <ErrorBanner message={error} onAction={() => { setActionError(null); reloadAll(); }} />}
            <PageHeader title="Registrations" actions={<button className="ad-btn" onClick={handleExport}>Export CSV</button>} />

            <div className="rg-find">
                <div className="ad-search-wrap">
                    <AiOutlineSearch className="ad-search-icon" />
                    <input className="ad-input" type="search" aria-label="Search" value={filter.search} onChange={e => change({ search: e.target.value })} placeholder="Name, team or ID, bib or phone" />
                </div>
                <select className="ad-select" aria-label="Circuit" value={filter.circuitId} onChange={e => change({ circuitId: e.target.value })}>
                    <option value="">All circuits</option>
                    {circuitOptions.map(([id, title]) => <option key={id} value={id}>{cap(title)}</option>)}
                </select>
                <select className="ad-select" aria-label="Riders" value={filter.kind} onChange={e => pickKind(e.target.value)}>
                    {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
            </div>

            <div>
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
                                        <tr key={reg.id} className="ad-tr" onClick={() => setSelected(reg)}>
                                            <td className="ad-td rg-bib"><Bib number={reg.bibNumber} color={colorOf(reg)} /></td>
                                            <td className="ad-td rg-name"><button title="View">{cap(reg.firstName)} {cap(reg.lastName)}</button>{reg.isMilitary && <small>Military</small>}</td>
                                            <td className="ad-td rg-team">{reg.teamName}</td>
                                            <td className="ad-td rg-circuit">{circuitShort(reg.circuitId)} <small>{reg.category}</small></td>
                                            <td className="ad-td rg-phone">{reg.phoneNumber}</td>
                                            <td className={`ad-td rg-amount${reg.totalAmount ? '' : ' is-none'}`}>{amountOf(reg)}</td>
                                            <td className="ad-td rg-status"><StatusPill status={reg.status} /></td>
                                            <td className="ad-td rg-date">{dayTime(reg.createdAt)}</td>
                                        </tr>
                                    ))}
                        </tbody>
                    </table>
                </div>
                <Pagination page={page} pages={pagination?.pages ?? 1} total={pagination?.total ?? 0} limit={LIMIT} onPage={setPage} />
            </div>

            <MilitaryEntriesPanel year={year} />

            {shown && <RiderDrawer key={shown.id} reg={shown} color={colorOf(shown)} amount={amountOf(shown)} canChange={hasRole(admin, 'admin')} onChanged={reloadAll} onClose={close} />}
        </>
    );
}
