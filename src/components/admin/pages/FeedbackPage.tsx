import { useState } from 'react';
import { adminApi } from '../api/adminApi';
import { useLoad } from '../hooks/useLoad';
import { formatDate } from '../ui/format';
import { useAdminShell } from '../useAdminShell';
import type { AdminFeedbackEntry as FeedbackEntry } from '../../../adminTypes';
import { AiOutlineClose, AiOutlineEye, AiOutlineReload } from 'react-icons/ai';
import { FilterBar, SearchFilter, SelectFilter } from '../ui/Filters';
import { EmptyState, ErrorBanner, TableHead } from '../ui/Feedback';
import KpiGrid from '../ui/KpiGrid';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';

const ROLE_LABELS: Record<string, string> = {
    CYCLIST: 'Cyclist',
    ATTENDEE: 'Attendee',
    SPONSOR: 'Sponsor',
    ORGANISER: 'Organiser',
};

const PAGE_SIZE = 12;

const displayName = (entry: FeedbackEntry) => {
    const name = [entry.firstName, entry.lastName].filter(Boolean).join(' ').trim();
    return name || 'Anonymous';
};

const FeedbackPage = () => {
    const { year } = useAdminShell();
    const feedback = useLoad(() => adminApi.feedback(year), String(year ?? ''), 'Failed to load feedback');
    const entries: FeedbackEntry[] = feedback.data?.entries ?? [];
    const averageRating = feedback.data?.averageRating ?? 0;
    const { loading, error, reload: fetchFeedback } = feedback;
    const [searchTerm, setSearchTerm] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<FeedbackEntry | null>(null);

    const filtered = entries.filter(e => {
        const q = searchTerm.toLowerCase();
        const matchesSearch = !q || [
            displayName(e),
            e.role,
            e.highlights,
            e.improvements,
        ].some(v => (v || '').toLowerCase().includes(q));
        const matchesRole = !roleFilter || e.role === roleFilter;
        return matchesSearch && matchesRole;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const pageEntries = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const roleCounts = entries.reduce<Record<string, number>>((acc, e) => {
        acc[e.role] = (acc[e.role] || 0) + 1;
        return acc;
    }, {});

    return (
        <>
            {error && <ErrorBanner message={error} onAction={fetchFeedback} />}
            <PageHeader title="Event Feedback" actions={
                <button className="ad-btn" onClick={fetchFeedback} disabled={loading}><AiOutlineReload className={loading ? 'ad-spinning' : undefined} /> Refresh</button>
            } />

            <KpiGrid items={[
                { label: 'Responses', val: entries.length },
                { label: 'Average rating', val: entries.length ? `${averageRating} / 5` : '—' },
                { label: 'Cyclists', val: roleCounts.CYCLIST || 0 },
                { label: 'Attendees', val: roleCounts.ATTENDEE || 0 },
                { label: 'Sponsors', val: roleCounts.SPONSOR || 0 },
                { label: 'Organisers', val: roleCounts.ORGANISER || 0 },
            ]} />

            <div className="ad-panel">
                <FilterBar>
                    <SearchFilter value={searchTerm} onChange={v => { setSearchTerm(v); setPage(1); }} placeholder="Name, role or comment…" />
                    <SelectFilter label="Role" value={roleFilter} onChange={v => { setRoleFilter(v); setPage(1); }} options={[['', 'All'], ...Object.entries(ROLE_LABELS)]} />
                </FilterBar>

                <div className="ad-panel-rel">
                    {loading && entries.length === 0 ? <EmptyState>Loading feedback…</EmptyState>
                        : filtered.length === 0 ? <EmptyState>{entries.length === 0 ? 'No feedback submitted yet.' : 'No responses match your filters.'}</EmptyState> : (
                        <div className="ad-table-wrap">
                            <table className="ad-table">
                                <TableHead columns={['#', 'Respondent', 'Role', 'Rating', 'Highlights', 'Improvements', 'Submitted', '']} />
                                <tbody>
                                    {pageEntries.map((entry, index) => (
                                        <tr key={entry.id} className="ad-tr">
                                            <td className="ad-td ad-mono">
                                                {(page - 1) * PAGE_SIZE + index + 1}
                                            </td>
                                            <td className="ad-td">
                                                <div className="ad-strong">{displayName(entry)}</div>
                                            </td>
                                            <td className="ad-td">
                                                {ROLE_LABELS[entry.role] || entry.role}
                                            </td>
                                            <td className="ad-td">
                                                {entry.rating} / 5
                                            </td>
                                            <td className="ad-td">
                                                <div className="ad-clip">
                                                    {entry.highlights || '—'}
                                                </div>
                                            </td>
                                            <td className="ad-td">
                                                <div className="ad-clip">
                                                    {entry.improvements || '—'}
                                                </div>
                                            </td>
                                            <td className="ad-td ad-mono">{formatDate(entry.createdAt)}</td>
                                            <td className="ad-td" style={{ textAlign: 'right' }}>
                                                <button
                                                    onClick={() => setSelected(entry)}
                                                    className="ad-row-btn"
                                                    title="View full response" aria-label="View full response"
                                                >
                                                    <AiOutlineEye />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {filtered.length > 0 && <Pagination page={page} pages={totalPages} total={filtered.length} limit={PAGE_SIZE} onPage={setPage} />}
                </div>
            </div>

            {selected && (
                <div className="ad-modal-overlay" onClick={() => setSelected(null)}>
                    <div className="ad-modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
                        <div className="ad-modal-header">
                            <h3 className="ad-modal-title">Feedback Response</h3>
                            <button className="ad-modal-close" aria-label="Close" onClick={() => setSelected(null)}><AiOutlineClose /></button>
                        </div>
                        <div className="ad-modal-body">
                            <div className="ad-m-grid">
                                <div>
                                    <div className="ad-filter-label">Respondent</div>
                                    <div className="ad-strong">{displayName(selected)}</div>
                                </div>
                                <div>
                                    <div className="ad-filter-label">Role</div>
                                    <div>{ROLE_LABELS[selected.role] || selected.role}</div>
                                </div>
                                <div>
                                    <div className="ad-filter-label">Rating</div>
                                    <div>{selected.rating} / 5</div>
                                </div>
                                <div>
                                    <div className="ad-filter-label">Submitted</div>
                                    <div>{formatDate(selected.createdAt)}</div>
                                </div>
                            </div>
                            <div>
                                <div className="ad-filter-label">What did we get right?</div>
                                <p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>
                                    {selected.highlights || '—'}
                                </p>
                            </div>
                            <div>
                                <div className="ad-filter-label">What should we improve for 2027?</div>
                                <p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>
                                    {selected.improvements || '—'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default FeedbackPage;
