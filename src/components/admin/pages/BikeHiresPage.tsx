import { useState } from 'react';
import { useLoad } from '../hooks/useLoad';
import { adminApi } from '../api/adminApi';
import { errorMessage } from '../api/http';
import type { AdminBikeHire as BikeHire } from '../../../adminTypes';
import { useAdminShell } from '../useAdminShell';
import { AiOutlineReload } from 'react-icons/ai';
import { FilterBar, SearchFilter, SelectFilter } from '../ui/Filters';
import { EmptyState, ErrorBanner, LoadingOverlay, TableHead } from '../ui/Feedback';
import { kes, statusLabel } from '../ui/format';
import KpiGrid from '../ui/KpiGrid';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import { StatusSelect } from '../ui/StatusPill';

const STATUSES: BikeHire['status'][] = ['PENDING', 'PAID', 'COLLECTED', 'RETURNED'];

const BikeHiresPage = () => {
    const { year } = useAdminShell();
    const list = useLoad(() => adminApi.bikeHires.list(year), String(year), 'Failed to fetch bike hires');
    // Status changes made here, shown until the next reload.
    const [changed, setChanged] = useState<Record<string, BikeHire['status']>>({});
    const [actionError, setActionError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [hiresPage, setHiresPage] = useState(1);
    const HIRES_LIMIT = 10;
    const hires = (list.data ?? []).map(h => (changed[h.id] ? { ...h, status: changed[h.id] } : h));
    const count = (status: BikeHire['status']) => hires.filter(h => h.status === status).length;
    const loading = list.loading;
    const error = actionError ?? list.error;

    const fetchHires = () => {
        setActionError(null);
        setChanged({});
        list.reload();
    };

    const updateStatus = async (id: string, status: BikeHire['status']) => {
        try {
            await adminApi.bikeHires.setStatus(id, status);
            setChanged(c => ({ ...c, [id]: status }));
        } catch (error) {
            setActionError(errorMessage(error, 'Failed to update bike hire'));
        }
    };

    const filteredHires = hires.filter(h => {
        const matchesSearch =
            h.registration.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            h.registration.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            h.registrationId.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'ALL' || h.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    return (
        <>
            {error && <ErrorBanner message={error} onAction={fetchHires} />}
            <PageHeader title="Bike Hires" actions={
                <button className="ad-btn" onClick={fetchHires} disabled={loading}><AiOutlineReload className={loading ? 'ad-spinning' : undefined} /> Refresh</button>
            } />

            <KpiGrid items={[
                { label: 'Total requests', val: hires.length },
                { label: 'Pending payment', val: count('PENDING') },
                { label: 'Paid and ready', val: count('PAID') },
                { label: 'Out for use', val: count('COLLECTED') },
                { label: 'Returned', val: count('RETURNED') },
                { label: 'Revenue', val: kes(hires.filter(h => h.status !== 'PENDING' && STATUSES.includes(h.status)).reduce((sum, h) => sum + (h.amount || 0), 0)) },
            ]} />

            <div className="ad-panel">
                <FilterBar>
                    <SearchFilter value={searchTerm} onChange={v => { setSearchTerm(v); setHiresPage(1); }} placeholder="Name or registration ID…" />
                    <SelectFilter label="Status" value={statusFilter} onChange={v => { setStatusFilter(v); setHiresPage(1); }}
                        options={[['ALL', 'All'], ...STATUSES.map(s => [s, statusLabel(s)] as const)]} />
                </FilterBar>

                <div className="ad-panel-rel">
                    {loading && <LoadingOverlay />}
                    {filteredHires.length === 0 ? <EmptyState>{loading ? 'Loading…' : 'No bike hire requests found.'}</EmptyState> : (
                        <>
                        <div className="ad-table-wrap">
                            <table className="ad-table">
                                <TableHead columns={['Rider', 'Contact', 'Registration', 'Amount', 'Status', '']} />
                                <tbody>
                                    {filteredHires.slice((hiresPage - 1) * HIRES_LIMIT, hiresPage * HIRES_LIMIT).map((hire) => (
                                        <tr key={hire.id} className="ad-tr">
                                            <td className="ad-td">
                                                <div className="ad-strong">{hire.registration.firstName} {hire.registration.lastName}</div>
                                                <div className="ad-sub">{statusLabel(hire.registration.type)}</div>
                                            </td>
                                            <td className="ad-td">
                                                <div className="ad-nowrap">{hire.registration.phoneNumber}</div>
                                                <div className="ad-sub">{hire.registration.email}</div>
                                            </td>
                                            <td className="ad-td ad-mono">
                                                {hire.registrationId}
                                            </td>
                                            <td className="ad-td ad-strong ad-nowrap">
                                                KES {(hire.amount || 0).toLocaleString()}
                                            </td>
                                            <td className="ad-td">
                                                <StatusSelect value={hire.status} options={STATUSES} color={hire.status === 'PENDING' ? 'var(--ad-accent)' : 'var(--ad-pl)'} onChange={s => updateStatus(hire.id, s as BikeHire['status'])} />
                                            </td>
                                            <td className="ad-td" style={{ textAlign: 'right' }}>
                                                <a href={`${import.meta.env.BASE_URL}profile/${hire.registrationId}`} target="_blank" rel="noreferrer" className="ad-link">View</a>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination page={hiresPage} pages={Math.max(1, Math.ceil(filteredHires.length / HIRES_LIMIT))} total={filteredHires.length} limit={HIRES_LIMIT} onPage={setHiresPage} />
                        </>
                    )}
                </div>
            </div>
        </>
    );
};

export default BikeHiresPage;
