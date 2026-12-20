/**
 * Military entries of the year, read only. A military entry is free when declared (the captain or
 * guardian ticked it, or a rider gave a service, rank or service number): no admin approval.
 */
import type { MilitaryEntry } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useLoad } from '../hooks/useLoad';
import { ErrorBanner, TableHead, TableMessage } from '../ui/Feedback';
import { cap, formatDate } from '../ui/format';

const COLUMNS = ['Riders', 'Service', 'Circuit', 'Status', 'Registered'];

const serviceOf = (r: MilitaryEntry['riders'][number]) => [r.service, r.rank, r.serviceNumber, r.unit].filter(Boolean).join(' · ');

export default function MilitaryEntriesPanel({ year }: { year: number | undefined }) {
    const list = useLoad(() => adminApi.registrations.military(year), `${year ?? ''}`, 'Could not load the military entries');
    const entries = list.data?.entries ?? [];

    return (
        <section className="ad-panel" aria-label="Military entries">
            <div className="ad-panel-head">
                <div className="ad-panel-title">Military entries{list.data ? ` · ${list.data.total}` : ''}</div>
            </div>
            {list.error && <ErrorBanner message={list.error} onAction={() => list.reload()} />}
            <div className="ad-table-wrap">
                <table className="ad-table">
                    <TableHead columns={COLUMNS} />
                    <tbody>
                        {list.loading && entries.length === 0 ? <TableMessage colSpan={5}>Loading…</TableMessage>
                            : entries.length === 0 ? <TableMessage colSpan={5}>No military entries.</TableMessage>
                                : entries.map(e => (
                                    <tr key={e.id} className="ad-tr">
                                        <td className="ad-td">
                                            {e.riders.length === 0 && <div className="ad-feed-sub">No riders yet</div>}
                                            {e.riders.map(r => <div key={r.id} style={{ fontWeight: 700, color: 'var(--ad-t1)' }}>{cap(r.firstName)} {cap(r.lastName)}</div>)}
                                            {e.teamName && <div className="ad-feed-sub">Team: {e.teamName}</div>}
                                        </td>
                                        <td className="ad-td ad-mono" style={{ fontSize: '0.75rem' }}>{e.riders.map(r => <div key={r.id}>{serviceOf(r) || '—'}</div>)}</td>
                                        <td className="ad-td">{e.circuitId.toUpperCase()}</td>
                                        <td className="ad-td">{cap(e.status.toLowerCase())}</td>
                                        <td className="ad-td ad-mono" style={{ fontSize: '0.72rem' }}>{formatDate(e.createdAt)}</td>
                                    </tr>
                                ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
