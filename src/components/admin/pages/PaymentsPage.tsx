import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LuTable } from 'react-icons/lu';
import type { AdminPayment } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { toCsv } from '../api/csv';
import { saveFile } from '../api/download';
import { errorMessage } from '../api/http';
import { useDebounced } from '../hooks/useDebounced';
import { useLoad } from '../hooks/useLoad';
import { ErrorBanner, LoadingOverlay, TableHead, TableMessage } from '../ui/Feedback';
import { FilterBar, FilterGroup, SearchFilter, SelectFilter } from '../ui/Filters';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import { StatusPill } from '../ui/StatusPill';
import { cap, formatDate, kes } from '../ui/format';
import { useAdminShell } from '../useAdminShell';

const LIMIT = 20;
/** Values of the status filter that mean "still to sort out" and not a stored status. */
const PROBLEM = 'problem:';
const EXPORT_LIMIT = 10_000;
const COLUMNS = ['Transaction Code', 'Phone', 'Amount', 'Status', 'Timestamp', 'For'];

/** What a payment was for, e.g. "Cycling · Bib 1024". */
function paidFor(p: AdminPayment): string {
    if (p.bikeHireId) return `Bike hire${p.bibNumber ? ` · Bib ${p.bibNumber}` : ''}`;
    if (p.registrationId) return `Cycling · ${p.bibNumber ? `Bib ${p.bibNumber}` : 'no bib yet'}`;
    if (p.raffleTicketIds?.length) return `Raffle · ${p.ticketNumbers?.length ? p.ticketNumbers.join(', ') : `${p.raffleTicketIds.length} unnumbered`}`;
    return p.donationId ? 'Donation' : '—';
}

// The type filter works on the page already loaded: the server cannot filter by type.
function matchesType(p: AdminPayment, type: string): boolean {
    if (type === 'cycling') return !!p.registrationId;
    if (type === 'raffle') return (p.raffleTicketIds?.length ?? 0) > 0;
    if (type === 'donation') return !!p.donationId;
    return true;
}

export default function PaymentsPage() {
    const { year } = useAdminShell();
    const [params] = useSearchParams();
    // The Overview opens this page with ?status=PAID, or ?problem=FAILED for the ones still to sort out.
    const [filter, setFilter] = useState({ status: params.get('problem') ? `${PROBLEM}${params.get('problem')}` : params.get('status') ?? '', search: params.get('search') ?? '', dateFrom: '', dateTo: '' });
    const [type, setType] = useState('');
    const [page, setPage] = useState(1);
    const [actionError, setActionError] = useState<string | null>(null);
    const search = useDebounced(filter.search);

    const problem = filter.status.startsWith(PROBLEM) ? filter.status.slice(PROBLEM.length) : '';
    const query = { year, status: problem ? '' : filter.status, problem, search, dateFrom: filter.dateFrom, dateTo: filter.dateTo };
    const list = useLoad(() => adminApi.payments.list({ ...query, page, limit: LIMIT }), JSON.stringify({ ...query, page }), 'Failed to load payments');
    const payments = list.data?.payments ?? [];
    const shown = payments.filter(p => matchesType(p, type));
    const pagination = list.data?.pagination;

    const change = (patch: Partial<typeof filter>) => { setFilter(f => ({ ...f, ...patch })); setPage(1); };

    const handleExport = async () => {
        try {
            const { payments: all } = await adminApi.payments.list({ ...query, search: filter.search, limit: EXPORT_LIMIT });
            saveFile(toCsv(
                ['TransactionCode', 'Phone', 'Amount', 'Status', 'Timestamp', 'RegistrationId', 'CreatedAt'],
                all.map(p => [p.mpesaReceiptNumber, p.phone, p.amount, p.status, p.transactionDate || new Date(p.createdAt).toISOString(), p.registrationId, new Date(p.createdAt).toLocaleString()]),
            ), `Payments-${year ?? 'all'}.csv`);
        } catch (e) {
            setActionError(errorMessage(e, 'Export failed'));
        }
    };

    const error = actionError ?? list.error;

    return (
        <>
            {error && <ErrorBanner message={error} onAction={() => { setActionError(null); list.reload(); }} />}
            <PageHeader
               
                title="Payments"
                actions={<button className="ad-btn ad-btn-primary" onClick={handleExport}><LuTable /> Export CSV</button>}
            />
            <div className="ad-panel">
                <FilterBar>
                    <SearchFilter value={filter.search} onChange={v => change({ search: v })} placeholder="Transaction code or phone…" />
                    <SelectFilter label="Status" value={filter.status} onChange={v => change({ status: v })}
                        options={[['', 'All'], ['PAID', 'Paid'], ['PENDING', 'Pending'], ['FAILED', 'Did not go through'], ['EXPIRED', 'No answer'], ['FLAGGED', 'Does not match'],
                            [`${PROBLEM}ALL`, 'To sort out: all'], [`${PROBLEM}FLAGGED`, 'To sort out: does not match'], [`${PROBLEM}FAILED`, 'To sort out: did not go through'], [`${PROBLEM}EXPIRED`, 'To sort out: no answer']]} />
                    <FilterGroup label="From">
                        <input className="ad-input" type="date" value={filter.dateFrom} onChange={e => change({ dateFrom: e.target.value })} style={{ minWidth: 130 }} />
                    </FilterGroup>
                    <FilterGroup label="To">
                        <input className="ad-input" type="date" value={filter.dateTo} onChange={e => change({ dateTo: e.target.value })} style={{ minWidth: 130 }} />
                    </FilterGroup>
                    <SelectFilter label="Type" value={type} onChange={setType}
                        options={[['', 'All Types'], ['cycling', 'Cycling'], ['raffle', 'Raffle'], ['donation', 'Donation']]} />
                </FilterBar>
                <div className="ad-panel-rel">
                    {list.loading && <LoadingOverlay />}
                    <div className="ad-table-wrap">
                        <table className="ad-table">
                            <TableHead columns={COLUMNS} />
                            <tbody>
                                {list.loading && payments.length === 0 ? <TableMessage colSpan={6}>Loading…</TableMessage>
                                    : shown.length === 0 ? <TableMessage colSpan={6}>No payments found.</TableMessage>
                                        : shown.map(p => (
                                            <tr key={p.id} className="ad-tr">
                                                <td className="ad-td ad-mono">{p.mpesaReceiptNumber || '—'}</td>
                                                <td className="ad-td">{p.phone || '—'}</td>
                                                <td className="ad-td ad-strong ad-nowrap">{kes(p.amount)}</td>
                                                <td className="ad-td"><StatusPill status={p.status} />{p.problem?.reason && <div className="ad-sub">{p.problem.reason}</div>}</td>
                                                <td className="ad-td ad-mono">{p.transactionDate ? String(p.transactionDate).slice(0, 8) : formatDate(p.createdAt)}</td>
                                                <td className="ad-td ad-mono">{p.problem?.name && <div className="ad-strong">{cap(p.problem.name)}</div>}{paidFor(p)}</td>
                                            </tr>
                                        ))}
                            </tbody>
                        </table>
                    </div>
                    <Pagination page={page} pages={pagination?.pages ?? 1} total={pagination?.total ?? 0} limit={LIMIT} onPage={setPage} />
                </div>
            </div>
        </>
    );
}
