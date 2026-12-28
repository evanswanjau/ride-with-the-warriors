import { useCallback, useState } from 'react';
import { LuDownload } from 'react-icons/lu';
import { useLocation } from 'react-router-dom';
import { adminApi } from '../api/adminApi';
import { useExport } from '../hooks/useExport';
import { useLoad } from '../hooks/useLoad';
import { useUrlFilters } from '../hooks/useUrlFilters';
import { inYear, searchLink } from '../links';
import { hasRole } from '../roles';
import BackLink from '../ui/BackLink';
import { Button } from '../ui/Button';
import CircuitName from '../ui/CircuitName';
import { ErrorBanner, TableMessage } from '../ui/Feedback';
import { cap, dayTime } from '../ui/format';
import Notice from '../ui/Notice';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import { useAdminShell } from '../useAdminShell';
import { pageNumber } from './moneyFilters';
import { fullName } from './registrationFields';
import Link from '../ui/Link';

const LIMIT = 50;
const COLUMNS = 6;

/** Who waits for a place once the ride is full, first come first. */
export default function WaitlistPage() {
    const { admin, year } = useAdminShell();
    const url = useUrlFilters();
    const here = useLocation();
    const state = { back: { to: `/admin/waitlist${here.search}`, label: 'the waiting list', state: here.state } };
    const [notice, setNotice] = useState<string | null>(null);
    const closeNotice = useCallback(() => setNotice(null), []);
    const file = useExport();

    const page = pageNumber(url);
    const query = { year, page, limit: LIMIT };
    const list = useLoad(() => adminApi.waitlist(query), JSON.stringify(query), 'Failed to load the waiting list');
    const entries = list.data?.entries ?? [];
    const total = list.data?.pagination.total ?? 0;
    const riders = list.data?.riders ?? 0;

    return (
        <>
            {list.error && <ErrorBanner message={list.error} onAction={list.reload} />}
            {file.error && <ErrorBanner message={file.error} actionLabel="Close" onAction={file.clearError} />}
            <BackLink />
            <PageHeader title="Waiting list" actions={hasRole(admin, 'admin') && total > 0 && (
                <Button disabled={file.busy} title="Downloads the whole waiting list"
                    onClick={() => file.run(() => adminApi.exports.waitlist({ year }), `waiting-list-${year ?? 'all'}.csv`, () => setNotice('Waiting list exported.'))}><LuDownload aria-hidden /> Export</Button>
            )} />

            <div className="ov-panel">
                <div className="rg-sum">
                    <p aria-live="polite">
                        {list.data && total > 0 && <><span><b>{total.toLocaleString()}</b> {total === 1 ? 'entry' : 'entries'}</span><span><b>{riders.toLocaleString()}</b> {riders === 1 ? 'rider' : 'riders'} waiting</span></>}
                    </p>
                    <Link action className="ad-link" to={inYear('/admin/events', year)} state={state}>Change the rider limit</Link>
                </div>
                <div className={`rg-list${list.loading ? ' is-loading' : ''}`} aria-busy={list.loading}>
                    <table className="ad-table mn-table">
                        <thead>
                            <tr>
                                <th className="ad-th">Who</th>
                                <th className="ad-th">Entry</th>
                                <th className="ad-th mn-mail">Email</th>
                                <th className="ad-th mn-amount">Riders</th>
                                <th className="ad-th">Place in line</th>
                                <th className="ad-th">Joined</th>
                            </tr>
                        </thead>
                        <tbody>
                            {entries.length === 0 && (
                                <TableMessage colSpan={COLUMNS}>
                                    {list.error ? 'The list could not be loaded.' : list.loading || !list.data ? 'Loading…' : 'Nobody is waiting. The list fills once every place is taken.'}
                                </TableMessage>
                            )}
                            {entries.map(e => {
                                const c = e.contact;
                                const name = c ? fullName({ firstName: c.firstName ?? '', lastName: c.lastName ?? '' }) || 'No name given' : 'No name given';
                                return (
                                    <tr key={e.id} className="ad-tr">
                                        <td className="ad-td mn-who">
                                            {c?.phone ? <Link className="mn-name" to={searchLink('registrations', c.phone, year)} state={state}>{name}</Link> : <span>{name}</span>}
                                            {c?.phone && <a className="mn-sub" href={`tel:${c.phone}`}>{c.phone}</a>}
                                        </td>
                                        <td className="ad-td mn-for">{e.circuitId ? <CircuitName circuit={e.circuitId} /> : 'No circuit yet'}<small className="mn-sub">{e.teamName ?? cap(e.type)}</small></td>
                                        <td className="ad-td mn-mail">{c?.email && <a className="mn-link" href={`mailto:${c.email}`}>{c.email}</a>}</td>
                                        <td className="ad-td mn-amount">{e.riders}<span className="ev-phone"> {e.riders === 1 ? 'rider' : 'riders'}</span></td>
                                        <td className="ad-td mn-status"><span className="ev-phone">Place </span><b>{e.position.toLocaleString()}</b></td>
                                        <td className="ad-td mn-date">{dayTime(e.joinedAt)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <Pagination page={page} pages={list.data?.pagination.pages ?? 1} total={total} limit={LIMIT} onPage={p => url.set({ page: p > 1 ? String(p) : '' })} />
            </div>
            <Notice message={notice} onClose={closeNotice} />
        </>
    );
}
