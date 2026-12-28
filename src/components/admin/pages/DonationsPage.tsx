import { useCallback, useState } from 'react';
import { LuCirclePlus, LuDownload, LuTrash2, LuWallet } from 'react-icons/lu';
import { useLocation } from 'react-router-dom';
import type { AdminDonation } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useExport } from '../hooks/useExport';
import { useLoad } from '../hooks/useLoad';
import { useUrlFilters } from '../hooks/useUrlFilters';
import { searchLink } from '../links';
import { hasRole } from '../roles';
import BackLink from '../ui/BackLink';
import { Button, IconButton, IconLink } from '../ui/Button';
import ConfirmWindow from '../ui/ConfirmWindow';
import { ErrorBanner, TableMessage } from '../ui/Feedback';
import { dayTime, kes, statusWord } from '../ui/format';
import Notice from '../ui/Notice';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import { StatusPill } from '../ui/StatusPill';
import Tabs from '../ui/Tabs';
import { useAdminShell } from '../useAdminShell';
import { moneyQuery, pageNumber } from './moneyFilters';
import MoneyTools from './MoneyTools';
import RecordPaymentWindow from './RecordPaymentWindow';
import Link from '../ui/Link';

const LIMIT = 25;
const COLUMNS = 7;
const STATUSES = ['PAID', 'PENDING', 'FAILED'];

export default function DonationsPage() {
    const { admin, year } = useAdminShell();
    const url = useUrlFilters();
    const here = useLocation();
    const state = { back: { to: `/admin/donations${here.search}`, label: 'donations', state: here.state } };
    const [deleting, setDeleting] = useState<AdminDonation | null>(null);
    const [paying, setPaying] = useState<AdminDonation | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const closeNotice = useCallback(() => setNotice(null), []);
    const file = useExport();
    const canChange = hasRole(admin, 'admin');

    const status = url.get('status').toUpperCase();
    const page = pageNumber(url);
    const filters = { ...moneyQuery(url, year), status };
    const query = { ...filters, page, limit: LIMIT };
    const list = useLoad(() => adminApi.donations.list(query), JSON.stringify(query), 'Failed to load donations');

    const donations = list.data?.donations ?? [];
    const totals = list.data?.totals;
    const counts = list.data?.counts;
    const donor = (d: AdminDonation) => d.name?.trim() || 'Anonymous';
    const payment = (d: AdminDonation) => searchLink('payments', d.mpesaCode || d.id, year);

    return (
        <>
            {list.error && <ErrorBanner message={list.error} onAction={list.reload} />}
            {file.error && <ErrorBanner message={file.error} actionLabel="Close" onAction={file.clearError} />}
            <BackLink />
            <PageHeader title="Donations" actions={canChange && (
                <Button disabled={file.busy} title="Downloads the donations in the list below"
                    onClick={() => file.run(() => adminApi.exports.donations(filters), `donations-${year ?? 'all'}.csv`, () => setNotice('Donations exported.'))}><LuDownload aria-hidden /> Export</Button>
            )} />

            <div className="ov-panel">
                <Tabs label="Status" value={status} onPick={v => url.set({ status: v })} tabs={[
                    { value: '', label: 'All', count: counts && Object.values(counts).reduce((n, c) => n + c, 0) },
                    ...STATUSES.map(s => ({ value: s, label: statusWord(s), count: counts && (counts[s] ?? 0) })),
                ]} />
                <MoneyTools url={url} placeholder="Search name, email, phone or M-Pesa code" />
                <div className="rg-sum">
                    <p aria-live="polite">
                        {totals && <span><b>{totals.count.toLocaleString()}</b> {totals.count === 1 ? 'donation' : 'donations'}</span>}
                        {!!totals?.paidKes && <span><b>{kes(totals.paidKes)}</b> received</span>}
                    </p>
                </div>
                <div className={`rg-list${list.loading ? ' is-loading' : ''}`} aria-busy={list.loading}>
                    <table className="ad-table mn-table">
                        <thead>
                            <tr>
                                <th className="ad-th">Donor</th>
                                <th className="ad-th">Email</th>
                                <th className="ad-th mn-amount">Amount</th>
                                <th className="ad-th">Status</th>
                                <th className="ad-th">M-Pesa code</th>
                                <th className="ad-th">When</th>
                                <th className="ad-th" aria-label="Actions" />
                            </tr>
                        </thead>
                        <tbody>
                            {donations.length === 0 && (
                                <TableMessage colSpan={COLUMNS}>
                                    {list.error ? 'The list could not be loaded.' : list.loading || !list.data ? 'Loading…' : 'No donations match. Try fewer filters or another spelling.'}
                                </TableMessage>
                            )}
                            {donations.map(d => (
                                <tr key={d.id} className="ad-tr">
                                    <td className="ad-td mn-who">
                                        {d.hasPayment ? <Link className="mn-name" to={payment(d)} state={state} title={donor(d)}>{donor(d)}</Link> : <span title={donor(d)}>{donor(d)}</span>}
                                        {d.phone && <a className="mn-sub" href={`tel:${d.phone}`}>{d.phone}</a>}
                                    </td>
                                    <td className="ad-td mn-for" title={d.email ?? undefined}>{d.email && <a className="mn-link" href={`mailto:${d.email}`}>{d.email}</a>}</td>
                                    <td className="ad-td mn-amount">{kes(d.amount)}</td>
                                    <td className="ad-td mn-status"><StatusPill status={d.status} /></td>
                                    <td className="ad-td mn-code">{d.mpesaCode}</td>
                                    <td className="ad-td mn-date">{dayTime(d.createdAt)}</td>
                                    <td className="ad-td mn-acts">
                                        {(d.hasPayment || canChange) && (
                                            <span className="ui-icons">
                                                {d.hasPayment && <IconLink label={`View the payment of ${donor(d)}`} tip="View payment" to={payment(d)} state={state}><LuWallet aria-hidden /></IconLink>}
                                                {canChange && d.status !== 'PAID' && <IconButton label={`Record the payment of ${donor(d)}`} tip="Record payment" onClick={() => setPaying(d)}><LuCirclePlus aria-hidden /></IconButton>}
                                                {hasRole(admin, 'super_admin') && <IconButton label={`Delete the donation of ${donor(d)}`} tip="Delete" danger onClick={() => setDeleting(d)}><LuTrash2 aria-hidden /></IconButton>}
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <Pagination page={page} pages={list.data?.pagination.pages ?? 1} total={list.data?.pagination.total ?? 0} limit={LIMIT} onPage={p => url.set({ page: p > 1 ? String(p) : '' })} />
            </div>

            {paying && <RecordPaymentWindow name={donor(paying)} what="donation" item={{ donationId: paying.id }} due={paying.amount} anyAmount onClose={() => setPaying(null)} onDone={message => { setPaying(null); setNotice(message); list.reload(); }} />}
            {deleting && (
                <ConfirmWindow
                    danger
                    title="Delete this donation?"
                    body={deleting.status === 'PAID' ? 'This money was received. Deleting takes the donation out of the totals for good and does not send the money back.' : 'It is removed for good. No money was received for it.'}
                    names={[{ name: donor(deleting), note: kes(deleting.amount) }]}
                    confirmLabel="Delete donation"
                    keepLabel="Keep the donation"
                    onConfirm={() => adminApi.donations.remove(deleting.id)}
                    onDone={() => { setDeleting(null); setNotice('Donation deleted.'); list.reload(); }}
                    onClose={() => setDeleting(null)}
                />
            )}
            <Notice message={notice} onClose={closeNotice} />
        </>
    );
}
