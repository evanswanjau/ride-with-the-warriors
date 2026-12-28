import { useCallback, useState } from 'react';
import { LuDownload, LuEye, LuPrinter, LuTrash2, LuUndo2, LuWallet } from 'react-icons/lu';
import { useLocation } from 'react-router-dom';
import type { AdminRaffleTicket } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useExport } from '../hooks/useExport';
import { useLoad } from '../hooks/useLoad';
import { useUrlFilters } from '../hooks/useUrlFilters';
import { searchLink } from '../links';
import { hasRole } from '../roles';
import BackLink from '../ui/BackLink';
import { Button, IconButton } from '../ui/Button';
import { ErrorBanner, TableMessage } from '../ui/Feedback';
import { dayTime, kes } from '../ui/format';
import Notice from '../ui/Notice';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import { StatusPill } from '../ui/StatusPill';
import Tabs from '../ui/Tabs';
import { useAdminShell } from '../useAdminShell';
import { moneyQuery, pageNumber, RAFFLE_TARGET } from './moneyFilters';
import MoneyTools from './MoneyTools';
import { DeleteTicketWindow, TicketWindow, UnpayTicketWindow } from './RaffleWindows';
import { ticketName } from './ticketName';
import { RecordTicketPayment } from './RecordItemPayment';
import { fullName } from './registrationFields';
import { useRaffleTicketPdf } from './useRaffleTicketPdf';
import Link from '../ui/Link';

const LIMIT = 25;
const COLUMNS = 7;

export default function RafflePage() {
    const { admin, year, event } = useAdminShell();
    const url = useUrlFilters();
    const here = useLocation();
    const state = { back: { to: `/admin/raffle${here.search}`, label: 'the raffle', state: here.state } };
    const [acting, setActing] = useState<{ kind: 'view' | 'mark' | 'delete'; ticket: AdminRaffleTicket } | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const closeNotice = useCallback(() => setNotice(null), []);
    const file = useExport();
    const pdf = useRaffleTicketPdf(year, event);
    const canChange = hasRole(admin, 'admin');

    const status = url.get('status').toUpperCase();
    const page = pageNumber(url);
    const filters = { ...moneyQuery(url, year), status, referralCode: url.get('referral') };
    const query = { ...filters, page, limit: LIMIT };
    const list = useLoad(() => adminApi.raffle.list(query), JSON.stringify(query), 'Failed to load the raffle tickets');

    const tickets = list.data?.tickets ?? [];
    const totals = list.data?.totals;
    const counts = list.data?.counts;
    const close = () => setActing(null);
    const done = (message: string) => { close(); setNotice(message); list.reload(); };

    return (
        <>
            {list.error && <ErrorBanner message={list.error} onAction={list.reload} />}
            {file.error && <ErrorBanner message={file.error} actionLabel="Close" onAction={file.clearError} />}
            {pdf.error && <ErrorBanner message={pdf.error} actionLabel="Close" onAction={pdf.clearError} />}
            <BackLink />
            <PageHeader title="Raffle tickets" actions={canChange && (
                <div className="rg-head-acts">
                    <Button disabled={file.busy} title="Downloads the tickets in the list below"
                        onClick={() => file.run(() => adminApi.exports.raffle(filters), `raffle-${year ?? 'all'}.csv`, () => setNotice('Tickets exported.'))}><LuDownload aria-hidden /> Export</Button>
                    <Button kind="main" disabled={pdf.printing} title="A PDF of every paid ticket of the year" onClick={pdf.generate}><LuPrinter aria-hidden /> {pdf.printing ? 'Preparing…' : 'Print tickets'}</Button>
                </div>
            )} />

            <div className="ov-panel">
                <Tabs label="Status" value={status} onPick={v => url.set({ status: v })} tabs={[
                    { value: '', label: 'All', count: counts && Object.values(counts).reduce((n, c) => n + c, 0) },
                    { value: 'PAID', label: 'Paid', count: counts && (counts.PAID ?? 0) },
                    { value: 'UNPAID', label: 'Not paid', count: counts && (counts.UNPAID ?? 0) },
                ]} />
                <MoneyTools url={url} placeholder="Search name, phone, ticket or M-Pesa code" ticks={[
                    { key: 'referral', label: 'Referral code', names: { NONE: 'No code' }, counts: list.data?.referrals },
                ]} />
                <div className="rg-sum">
                    <p aria-live="polite">
                        {totals && <span><b>{totals.count.toLocaleString()}</b> {totals.count === 1 ? 'ticket' : 'tickets'}</span>}
                        {!!totals?.paidKes && <span><b>{kes(totals.paidKes)}</b> paid</span>}
                    </p>
                    {totals && !!year && <span className="mn-left"><b>{totals.sold.toLocaleString()}</b> of {RAFFLE_TARGET} sold in {year}</span>}
                </div>
                <div className={`rg-list${list.loading ? ' is-loading' : ''}`} aria-busy={list.loading}>
                    <table className="ad-table mn-table">
                        <thead>
                            <tr>
                                <th className="ad-th">Buyer</th>
                                <th className="ad-th">Ticket</th>
                                <th className="ad-th mn-mail">Email</th>
                                <th className="ad-th">Referral code</th>
                                <th className="ad-th">Status</th>
                                <th className="ad-th">Bought</th>
                                <th className="ad-th" aria-label="Actions" />
                            </tr>
                        </thead>
                        <tbody>
                            {tickets.length === 0 && (
                                <TableMessage colSpan={COLUMNS}>
                                    {list.error ? 'The list could not be loaded.' : list.loading || !list.data ? 'Loading…' : 'No tickets match. Try fewer filters or another spelling.'}
                                </TableMessage>
                            )}
                            {tickets.map(t => {
                                const which = `${ticketName(t)} of ${fullName(t)}`;
                                const open = (kind: 'view' | 'mark' | 'delete') => () => setActing({ kind, ticket: t });
                                return (
                                    <tr key={t.id} className="ad-tr">
                                        <td className="ad-td mn-who">
                                            <button type="button" className="mn-name" title={fullName(t)} onClick={open('view')}>{fullName(t)}</button>
                                            {t.phoneNumber && <a className="mn-sub" href={`tel:${t.phoneNumber}`}>{t.phoneNumber}</a>}
                                        </td>
                                        <td className="ad-td mn-for">{t.ticketNumber || 'No number yet'}</td>
                                        <td className="ad-td mn-mail" title={t.email ?? undefined}>{t.email && <a className="mn-link" href={`mailto:${t.email}`}>{t.email}</a>}</td>
                                        <td className="ad-td mn-code">{t.referralCode && <Link className="mn-link" to={searchLink('referrals', t.referralCode, year)} state={state}>{t.referralCode}</Link>}</td>
                                        <td className="ad-td mn-status"><StatusPill status={t.status} /></td>
                                        <td className="ad-td mn-date">{dayTime(t.createdAt)}</td>
                                        <td className="ad-td mn-acts">
                                            <span className="ui-icons">
                                                <IconButton label={`View ${which}`} tip="View" onClick={open('view')}><LuEye aria-hidden /></IconButton>
                                                {canChange && (t.status === 'PAID'
                                                    ? <IconButton label={`Mark ${which} not paid`} tip="Mark not paid" onClick={open('mark')}><LuUndo2 aria-hidden /></IconButton>
                                                    : <IconButton label={`Record a payment for ${which}`} tip="Record payment" onClick={open('mark')}><LuWallet aria-hidden /></IconButton>)}
                                                {hasRole(admin, 'super_admin') && <IconButton label={`Delete ${which}`} tip="Delete" danger onClick={open('delete')}><LuTrash2 aria-hidden /></IconButton>}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <Pagination page={page} pages={list.data?.pagination.pages ?? 1} total={list.data?.pagination.total ?? 0} limit={LIMIT} onPage={p => url.set({ page: p > 1 ? String(p) : '' })} />
            </div>

            {acting?.kind === 'view' && <TicketWindow ticket={acting.ticket} year={year} state={state} canChange={canChange} onMark={() => setActing({ kind: 'mark', ticket: acting.ticket })} onClose={close} />}
            {acting?.kind === 'mark' && (acting.ticket.status === 'PAID' ? <UnpayTicketWindow ticket={acting.ticket} onClose={close} onDone={done} />
                : <RecordTicketPayment ticket={acting.ticket} year={year} onClose={close} onDone={done} />)}
            {acting?.kind === 'delete' && <DeleteTicketWindow ticket={acting.ticket} onClose={close} onDone={done} />}
            {pdf.printArea}
            <Notice message={notice} onClose={closeNotice} />
        </>
    );
}
