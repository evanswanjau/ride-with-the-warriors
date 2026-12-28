import { useCallback, useState } from 'react';
import { LuBan, LuCircleCheck, LuDownload, LuLink, LuPencil, LuPlus } from 'react-icons/lu';
import { useLocation } from 'react-router-dom';
import { SITE_URL } from '../../../config';
import type { AdminReferral } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useExport } from '../hooks/useExport';
import { useLoad } from '../hooks/useLoad';
import { useUrlFilters } from '../hooks/useUrlFilters';
import { inYear } from '../links';
import { hasRole } from '../roles';
import BackLink from '../ui/BackLink';
import { Button, IconButton } from '../ui/Button';
import ConfirmWindow from '../ui/ConfirmWindow';
import { ErrorBanner, TableMessage } from '../ui/Feedback';
import Notice from '../ui/Notice';
import PageHeader from '../ui/PageHeader';
import { StatusPill } from '../ui/StatusPill';
import Pagination from '../ui/Pagination';
import SearchBox from '../ui/SearchBox';
import SortHead, { type Sort } from '../ui/SortHead';
import Tabs from '../ui/Tabs';
import { useAdminShell } from '../useAdminShell';
import { pageNumber } from './moneyFilters';
import ReferralWindow from './ReferralWindow';
import Link from '../ui/Link';

const LIMIT = 25;
const COLUMNS = 8;
/** The table's head sorts on a wide screen; a phone has this list. */
const SORTS = [['', 'Newest first'], ['paid desc', 'Most paid tickets'], ['tickets desc', 'Most tickets'], ['clicks desc', 'Most clicks'], ['name asc', 'Name']] as const;

export default function ReferralsPage() {
    const { admin, year } = useAdminShell();
    const url = useUrlFilters();
    const here = useLocation();
    const state = { back: { to: `/admin/referrals${here.search}`, label: 'referrals', state: here.state } };
    const [acting, setActing] = useState<{ kind: 'new' } | { kind: 'edit' | 'switch'; referral: AdminReferral } | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [copyError, setCopyError] = useState<string | null>(null);
    const closeNotice = useCallback(() => setNotice(null), []);
    const file = useExport();
    const canChange = hasRole(admin, 'admin');

    const status = url.get('status').toLowerCase();
    const page = pageNumber(url);
    const sort: Sort = { by: url.get('sort'), dir: url.get('dir') === 'desc' ? 'desc' : 'asc' };
    const sorted = sort.by ? `${sort.by} ${sort.dir}` : '';
    const filters = { year, status, search: url.get('search').trim(), sort: sort.by, dir: sort.by ? sort.dir : '' };
    const query = { ...filters, page, limit: LIMIT };
    const list = useLoad(() => adminApi.referrals.list(query), JSON.stringify(query), 'Failed to load the referral codes');

    const referrals = list.data?.referrals ?? [];
    const counts = list.data?.counts;
    const totals = list.data?.totals;
    const total = list.data?.pagination.total;
    const onSort = (s: Sort) => url.set({ sort: s.by, dir: s.by ? s.dir : '' });
    const close = () => setActing(null);
    const done = (message: string) => { close(); setNotice(message); list.reload(); };
    const tickets = (code: string, paid?: boolean) => inYear(`/admin/raffle?referral=${encodeURIComponent(code)}${paid ? '&status=PAID' : ''}`, year);

    const copyLink = async (r: AdminReferral) => {
        const link = `${SITE_URL}?ref=${encodeURIComponent(r.code)}`;
        setCopyError(null);
        try {
            await navigator.clipboard.writeText(link);
            setNotice(`Copied: ${link}`);
        } catch {
            // The browser said no; show the link so it can be copied by hand.
            setCopyError(`The link could not be copied. It is ${link}`);
        }
    };

    return (
        <>
            {list.error && <ErrorBanner message={list.error} onAction={list.reload} />}
            {file.error && <ErrorBanner message={file.error} actionLabel="Close" onAction={file.clearError} />}
            {copyError && <ErrorBanner message={copyError} actionLabel="Close" onAction={() => setCopyError(null)} />}
            <BackLink />
            <PageHeader title="Referrals" actions={(
                <div className="rg-head-acts">
                    {canChange && (
                        <Button disabled={file.busy} title="Downloads the codes in the list below and the tickets bought with them"
                            onClick={() => file.run(() => adminApi.referrals.exportCsv(filters), `referrals-${year ?? 'all'}.csv`, () => setNotice('Referrals exported.'))}><LuDownload aria-hidden /> Export</Button>
                    )}
                    {canChange && <Button kind="main" onClick={() => setActing({ kind: 'new' })}><LuPlus aria-hidden /> New code</Button>}
                </div>
            )} />

            <div className="ov-panel">
                <Tabs label="Status" value={status} onPick={v => url.set({ status: v })} tabs={[
                    { value: '', label: 'All', count: counts && counts.active + counts.inactive },
                    { value: 'active', label: 'Active', count: counts?.active },
                    { value: 'inactive', label: 'Inactive', count: counts?.inactive },
                ]} />
                <div className="ui-tools rg-tools">
                    <SearchBox value={url.get('search')} onSearch={search => url.set({ search })} placeholder="Search name, code, email or phone" />
                </div>
                <div className="rg-sum">
                    <p aria-live="polite">
                        {total !== undefined && <span><b>{total.toLocaleString()}</b> {total === 1 ? 'code' : 'codes'}</span>}
                        {totals && <span><b>{totals.paid.toLocaleString()}</b> of {totals.tickets.toLocaleString()} tickets paid{year ? ` in ${year}` : ''}</span>}
                        {totals && <span><b>{totals.clicks.toLocaleString()}</b> clicks since the start</span>}
                    </p>
                    <select className="ui-in rg-sort" aria-label="Sort by" value={sorted} onChange={e => { const [by, dir] = e.target.value.split(' '); onSort({ by, dir: dir as Sort['dir'] }); }}>
                        {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                        {!SORTS.some(([v]) => v === sorted) && <option value={sorted}>{sort.by === 'name' ? 'Name, Z to A' : `Fewest ${sort.by === 'paid' ? 'paid tickets' : sort.by}`}</option>}
                    </select>
                </div>
                <div className={`rg-list${list.loading ? ' is-loading' : ''}`} aria-busy={list.loading}>
                    <table className="ad-table mn-table rf-table">
                        <thead>
                            <tr>
                                <SortHead label="Person" by="name" sort={sort} onSort={onSort} />
                                <th className="ad-th">Code</th>
                                <th className="ad-th">Contact</th>
                                <SortHead label="Clicks" by="clicks" first="desc" sort={sort} onSort={onSort} />
                                <SortHead label="Tickets" by="tickets" first="desc" sort={sort} onSort={onSort} />
                                <SortHead label="Paid" by="paid" first="desc" sort={sort} onSort={onSort} />
                                <th className="ad-th">Status</th>
                                <th className="ad-th" aria-label="Actions" />
                            </tr>
                        </thead>
                        <tbody>
                            {referrals.length === 0 && (
                                <TableMessage colSpan={COLUMNS}>
                                    {list.error ? 'The list could not be loaded.' : list.loading || !list.data ? 'Loading…' : url.get('search') || status ? 'No codes match. Try another tab or spelling.' : 'No referral codes yet.'}
                                </TableMessage>
                            )}
                            {referrals.map(r => (
                                <tr key={r.id} className="ad-tr">
                                    <td className="ad-td mn-who" title={r.influencerName}>
                                        {canChange ? <button type="button" className="mn-name" onClick={() => setActing({ kind: 'edit', referral: r })}>{r.influencerName}</button> : <span className="mn-name rf-name">{r.influencerName}</span>}
                                    </td>
                                    <td className="ad-td mn-for">{r.code}</td>
                                    <td className="ad-td rf-contact">
                                        {r.influencerPhone && <a className="mn-link" href={`tel:${r.influencerPhone}`}>{r.influencerPhone}</a>}
                                        {r.influencerEmail && <a className="mn-sub" title={r.influencerEmail} href={`mailto:${r.influencerEmail}`}>{r.influencerEmail}</a>}
                                    </td>
                                    <td className="ad-td rf-n" data-label="Clicks">{r.clicks.toLocaleString()}</td>
                                    <td className="ad-td rf-n" data-label="Tickets">{r.totalTickets ? <Link className="ad-link" to={tickets(r.code)} state={state} aria-label={`${r.totalTickets} tickets with ${r.code}`}>{r.totalTickets.toLocaleString()}</Link> : 0}</td>
                                    <td className="ad-td rf-n" data-label="Paid">{r.paidTickets ? <Link className="ad-link" to={tickets(r.code, true)} state={state} aria-label={`${r.paidTickets} paid tickets with ${r.code}`}>{r.paidTickets.toLocaleString()}</Link> : 0}</td>
                                    <td className="ad-td mn-status"><StatusPill status={r.isActive ? 'ACTIVE' : 'INACTIVE'} /></td>
                                    <td className="ad-td mn-acts">
                                        <span className="ui-icons">
                                            <IconButton label={`Copy the link of ${r.influencerName}`} tip="Copy link" onClick={() => copyLink(r)}><LuLink aria-hidden /></IconButton>
                                            {canChange && <IconButton label={`Edit ${r.influencerName}`} tip="Edit" onClick={() => setActing({ kind: 'edit', referral: r })}><LuPencil aria-hidden /></IconButton>}
                                            {canChange && (r.isActive
                                                ? <IconButton label={`Deactivate ${r.code}`} tip="Deactivate" danger onClick={() => setActing({ kind: 'switch', referral: r })}><LuBan aria-hidden /></IconButton>
                                                : <IconButton label={`Activate ${r.code}`} tip="Activate" onClick={() => setActing({ kind: 'switch', referral: r })}><LuCircleCheck aria-hidden /></IconButton>)}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <Pagination page={page} pages={list.data?.pagination.pages ?? 1} total={total ?? 0} limit={LIMIT} onPage={p => url.set({ page: p > 1 ? String(p) : '' })} />
            </div>

            {acting?.kind === 'new' && <ReferralWindow year={year} onClose={close} onDone={done} />}
            {acting?.kind === 'edit' && <ReferralWindow referral={acting.referral} year={year} onClose={close} onDone={done} />}
            {acting?.kind === 'switch' && <SwitchWindow referral={acting.referral} onClose={close} onDone={done} />}
            <Notice message={notice} onClose={closeNotice} />
        </>
    );
}

/** Deactivates a code, or brings it back. */
function SwitchWindow({ referral: r, onClose, onDone }: { referral: AdminReferral; onClose: () => void; onDone: (message: string) => void }) {
    const on = r.isActive;
    return (
        <ConfirmWindow
            danger={on}
            title={on ? `Deactivate ${r.code}?` : `Activate ${r.code}?`}
            body={on ? 'Clicks on this link stop counting. The link still opens the raffle, and tickets bought with it still show the code. You can activate it again.' : 'Clicks on this link count again.'}
            names={[{ name: r.influencerName, note: r.code }]}
            confirmLabel={on ? 'Deactivate' : 'Activate'}
            keepLabel="Leave it"
            onConfirm={() => adminApi.referrals.update(r.id, { isActive: !on })}
            onDone={() => onDone(on ? `${r.code} is no longer active.` : `${r.code} is active again.`)}
            onClose={onClose}
        />
    );
}
