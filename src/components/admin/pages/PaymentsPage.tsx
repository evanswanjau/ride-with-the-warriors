import { useCallback, useState } from 'react';
import { LuCircleCheck, LuCircleX, LuDownload, LuScale, LuWallet } from 'react-icons/lu';
import { useLocation } from 'react-router-dom';
import type { AdminPayment, ProblemKind } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useExport } from '../hooks/useExport';
import { useLoad } from '../hooks/useLoad';
import { useUrlFilters } from '../hooks/useUrlFilters';
import { inYear, searchLink } from '../links';
import { hasRole } from '../roles';
import BackLink, { type Back } from '../ui/BackLink';
import { Button, IconButton } from '../ui/Button';
import { ErrorBanner, TableMessage } from '../ui/Feedback';
import { cap, dayTime, kes, statusWord } from '../ui/format';
import Notice from '../ui/Notice';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import { StatusPill } from '../ui/StatusPill';
import Tabs from '../ui/Tabs';
import { useAdminShell } from '../useAdminShell';
import { moneyQuery, pageNumber } from './moneyFilters';
import FindToPay from './FindToPay';
import MoneyTools from './MoneyTools';
import ProblemWindow from './ProblemWindow';
import ReportedPayments from './ReportedPayments';
import ResolvePaymentWindow from './ResolvePaymentWindow';
import UnmatchedMoney from './UnmatchedMoney';
import Link from '../ui/Link';

const LIMIT = 25;
const COLUMNS = 7;
const PURPOSES = { registration: 'Ride entry', raffle: 'Raffle', donation: 'Donation', bike: 'Hire bike' };
const KINDS: ProblemKind[] = ['FLAGGED', 'FAILED', 'EXPIRED'];
/** Money that is here, but could not do its job yet. */
const waits = (p: AdminPayment) => !!p.problem && !p.problemResolvedAt;
/** Under All: tries that did not end in a payment, the ones since paid included. */
const OTHER_STATUSES = Object.fromEntries(['PENDING', ...KINDS].map(s => [s, statusWord(s)]));

/** What the money was for, with the team, bib or ticket numbers. */
function PaidFor({ p, year, state }: { p: AdminPayment; year: number | undefined; state: { back: Back } }) {
    if (p.paidFor === 'raffle') {
        const numbers = p.ticketNumbers.join(', ');
        return <>{p.ticketNumbers.length > 1 ? 'Raffle tickets' : 'Raffle ticket'}<small className="mn-sub" title={numbers}>{numbers}</small></>;
    }
    if (p.paidFor === 'bike') return p.registrationId ? <Link className="mn-link" to={searchLink('bike-hires', p.registrationId, year)} state={state}>Hire bike</Link> : <>Hire bike</>;
    if (p.paidFor === 'registration') return <>Ride entry<small className="mn-sub">{p.teamName ?? (p.bibNumber && `Bib ${p.bibNumber}`)}</small></>;
    return <>{p.paidFor === 'donation' ? 'Donation' : 'Not known'}</>;
}

export default function PaymentsPage() {
    const { admin, year } = useAdminShell();
    const url = useUrlFilters();
    const here = useLocation();
    // The page a name opens can come back to this same list.
    const state = { back: { to: `/admin/payments${here.search}`, label: 'payments', state: here.state } };
    const [acting, setActing] = useState<{ action: 'accept' | 'reject' | 'decide'; payment: AdminPayment } | null>(null);
    const [finding, setFinding] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);
    const closeNotice = useCallback(() => setNotice(null), []);
    const file = useExport();
    const canChange = hasRole(admin, 'admin');

    const problem = url.get('problem').toUpperCase();
    const status = problem ? '' : url.get('status').toUpperCase();
    const tab = problem ? 'PROBLEMS' : status === 'PAID' ? 'PAID' : '';
    const page = pageNumber(url);
    const filters = { ...moneyQuery(url, year), status, problem, purpose: url.get('purpose') };
    const query = { ...filters, page, limit: LIMIT };
    const list = useLoad(() => adminApi.payments.list(query), JSON.stringify(query), 'Failed to load payments');

    // Neither is tied to a year: the site does not know what this money is for, and a rider waits for an answer whatever the year.
    const lost = useLoad(() => (canChange ? adminApi.payments.unmatched() : Promise.resolve({ unmatched: [] })), String(canChange), 'Failed to load the money we cannot place');
    const said = useLoad(() => (canChange ? adminApi.payments.reports() : Promise.resolve({ reports: [] })), String(canChange), 'Failed to load the payments riders told us about');

    const payments = list.data?.payments ?? [];
    const totals = list.data?.totals;
    const counts = list.data?.counts;
    const problems = list.data?.problems;
    const placed = problems && KINDS.reduce((n, k) => n + problems[k], 0);
    const toSort = placed === undefined ? undefined : placed + (lost.data?.unmatched.length ?? 0) + (said.data?.reports.length ?? 0);
    const done = (message: string) => { setActing(null); setFinding(false); setNotice(message); list.reload(); lost.reload(); said.reload(); };

    return (
        <>
            {list.error && <ErrorBanner message={list.error} onAction={list.reload} />}
            {file.error && <ErrorBanner message={file.error} actionLabel="Close" onAction={file.clearError} />}
            <BackLink />
            <PageHeader title="Payments" actions={canChange && (
                <div className="rg-head-acts">
                <Button kind="main" onClick={() => setFinding(true)}><LuWallet aria-hidden /> Record a payment</Button>
                <Button disabled={file.busy} title="Downloads the payments in the list below"
                    onClick={() => file.run(() => adminApi.exports.payments(filters), `payments-${year ?? 'all'}.csv`, () => setNotice('Payments exported.'))}><LuDownload aria-hidden /> Export</Button>
                </div>
            )} />

            <div className="ov-panel">
                <Tabs label="Payments" value={tab} onPick={v => url.set({ status: v === 'PAID' ? 'PAID' : '', problem: v === 'PROBLEMS' ? 'ALL' : '' })} tabs={[
                    { value: '', label: 'All', count: counts && Object.values(counts).reduce((n, c) => n + c, 0) },
                    { value: 'PAID', label: 'Paid', count: counts && (counts.PAID ?? 0) },
                    { value: 'PROBLEMS', label: 'To sort out', count: toSort, todo: true },
                ]} />
                {problem && (
                    <div className="mn-kinds" role="group" aria-label="What went wrong">
                        {(['ALL', ...KINDS] as const).map(k => (
                            <button key={k} type="button" aria-pressed={problem === k} onClick={() => url.set({ problem: k })}>
                                {k === 'ALL' ? 'All' : k === 'FLAGGED' ? 'To decide' : statusWord(k)} <span>{(k === 'ALL' ? placed : problems?.[k])?.toLocaleString() ?? ''}</span>
                            </button>
                        ))}
                    </div>
                )}
                {(problem === 'ALL' || problem === 'FLAGGED') && <ReportedPayments list={said} state={state} onDone={done} />}
                {(problem === 'ALL' || problem === 'FLAGGED') && <UnmatchedMoney list={lost} year={year} state={state} onDone={done} />}
                <MoneyTools url={url} placeholder="Search name, phone, M-Pesa code or team" ticks={[
                    { key: 'purpose', label: 'For', names: PURPOSES, counts: list.data?.purposes },
                    ...(tab === '' ? [{ key: 'status', label: 'Status', names: OTHER_STATUSES, counts: counts && Object.keys(OTHER_STATUSES).map(value => ({ value, count: counts[value] ?? 0 })) }] : []),
                ]} />
                <div className="rg-sum">
                    <p aria-live="polite">
                        {totals && <span><b>{totals.count.toLocaleString()}</b> {totals.count === 1 ? 'payment' : 'payments'}</span>}
                        {!!totals?.paidKes && <span><b>{kes(totals.paidKes)}</b> received</span>}
                        {!!totals?.refundedKes && <span><b>{kes(totals.refundedKes)}</b> given back</span>}
                    </p>
                </div>
                <div className={`rg-list${list.loading ? ' is-loading' : ''}`} aria-busy={list.loading}>
                    <table className="ad-table mn-table">
                        <thead>
                            <tr>
                                <th className="ad-th">Who paid</th>
                                <th className="ad-th">For</th>
                                <th className="ad-th mn-amount">Amount</th>
                                <th className="ad-th">Status</th>
                                <th className="ad-th">M-Pesa code</th>
                                <th className="ad-th">When</th>
                                <th className="ad-th" aria-label="Actions" />
                            </tr>
                        </thead>
                        <tbody>
                            {payments.length === 0 && (
                                <TableMessage colSpan={COLUMNS}>
                                    {list.error ? 'The list could not be loaded.' : list.loading || !list.data ? 'Loading…'
                                        : problem && !placed ? 'Nothing to sort out here.' : 'No payments match. Try fewer filters or another spelling.'}
                                </TableMessage>
                            )}
                            {payments.map(p => {
                                const who = p.payer ? cap(p.payer.name) : 'Not known';
                                return (
                                    <tr key={p.id} className="ad-tr">
                                        <td className="ad-td mn-who">
                                            {p.payer ? <Link className="mn-name" to={inYear(p.payer.link, year)} state={state} title={who}>{who}</Link> : <span>{who}</span>}
                                            {p.phone && <a className="mn-sub" href={`tel:${p.phone}`}>{p.phone}</a>}
                                        </td>
                                        <td className="ad-td mn-for"><PaidFor p={p} year={year} state={state} /></td>
                                        <td className="ad-td mn-amount">{kes(p.amount)}</td>
                                        <td className="ad-td mn-status">{waits(p) ? <StatusPill status="FLAGGED" word="To decide" /> : <StatusPill status={p.status} />}{p.reason && <small className="mn-sub">{p.reason}</small>}</td>
                                        <td className="ad-td mn-code">{p.mpesaReceiptNumber ?? p.mismatch?.receipt}</td>
                                        <td className="ad-td mn-date">{dayTime(p.createdAt)}</td>
                                        <td className="ad-td mn-acts">
                                            {canChange && waits(p) && <Button aria-label={`Decide on the payment of ${who}`} onClick={() => setActing({ action: 'decide', payment: p })}><LuScale aria-hidden /> Decide</Button>}
                                            {canChange && p.status === 'FLAGGED' && (
                                                <span className="ui-icons">
                                                    <IconButton label={`Accept the payment of ${who}`} tip="Accept" onClick={() => setActing({ action: 'accept', payment: p })}><LuCircleCheck aria-hidden /></IconButton>
                                                    <IconButton label={`Reject the payment of ${who}`} tip="Reject" danger onClick={() => setActing({ action: 'reject', payment: p })}><LuCircleX aria-hidden /></IconButton>
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <Pagination page={page} pages={list.data?.pagination.pages ?? 1} total={list.data?.pagination.total ?? 0} limit={LIMIT} onPage={p => url.set({ page: p > 1 ? String(p) : '' })} />
            </div>

            {finding && <FindToPay year={year} onClose={() => setFinding(false)} onDone={done} />}
            {acting && (acting.action === 'decide' ? <ProblemWindow payment={acting.payment} onClose={() => setActing(null)} onDone={done} />
                : <ResolvePaymentWindow action={acting.action} payment={acting.payment} onClose={() => setActing(null)} onDone={done} />)}
            <Notice message={notice} onClose={closeNotice} />
        </>
    );
}
