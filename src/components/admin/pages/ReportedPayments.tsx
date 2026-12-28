import { useState } from 'react';
import type { PaymentReport } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import type { Loaded } from '../hooks/useLoad';
import { inYear, searchLink } from '../links';
import type { Back } from '../ui/BackLink';
import { Button } from '../ui/Button';
import ConfirmWindow from '../ui/ConfirmWindow';
import { ErrorBanner } from '../ui/Feedback';
import { dayTime, kes } from '../ui/format';
import Link from '../ui/Link';
import ApproveReportWindow from './ApproveReportWindow';
import { reportWarning, reportedFor, senderName } from './reportWords';

interface Props {
    list: Loaded<{ reports: PaymentReport[] }>;
    state: { back: Back };
    onDone: (message: string) => void;
}

/** Riders who say they paid and got no confirmation. Nothing is paid until an admin approves it. */
export default function ReportedPayments({ list, state, onDone }: Props) {
    const [acting, setActing] = useState<{ action: 'approve' | 'reject'; report: PaymentReport } | null>(null);
    const rows = list.data?.reports ?? [];
    // Another admin may have decided meanwhile: show the list as it is now.
    const close = () => { setActing(null); list.reload(); };
    const done = (message: string) => { setActing(null); onDone(message); };
    if (list.error) return <ErrorBanner message={list.error} onAction={list.reload} />;
    if (!rows.length) return null;
    return (
        <section className="mn-lost mn-said" aria-labelledby="mn-said">
            <h2 id="mn-said">Riders who say they paid <span>{rows.length.toLocaleString()}</span></h2>
            <p>They got no confirmation. Look for the code on the M-Pesa or DTB statement, then approve or reject.</p>
            <ul>
                {rows.map(r => {
                    const who = senderName(r);
                    const warning = reportWarning(r);
                    return (
                        <li key={r.id}>
                            <span>
                                {r.registrationId ? <Link className="mn-link" to={inYear(`/admin/registrations/${r.registrationId}`, r.eventYear)} state={state}><b>{who}</b></Link> : <b>{who}</b>}
                                <small className="mn-sub">{reportedFor(r)}</small>
                            </span>
                            <span><b>{kes(r.amountKes)}</b><small className="mn-sub">{r.dueKes == null ? 'Nothing due now' : `${kes(r.dueKes)} due`}</small></span>
                            <span>{r.mpesaCode}<small className="mn-sub">from <a className="mn-link" href={`tel:${r.phone}`}>{r.phone}</a></small></span>
                            <span className="mn-said-when">{dayTime(r.createdAt)}</span>
                            <span className="mn-lost-acts">
                                <Button aria-label={`Reject the report of ${who}, code ${r.mpesaCode}`} onClick={() => setActing({ action: 'reject', report: r })}>Reject</Button>
                                {r.canApprove && <Button kind="main" aria-label={`Approve the report of ${who}, code ${r.mpesaCode}`} onClick={() => setActing({ action: 'approve', report: r })}>Approve</Button>}
                            </span>
                            {(r.note || warning) && (
                                <div className="mn-said-more">
                                    {r.note && <span>“{r.note}”</span>}
                                    {warning && <strong>{warning}{r.canApprove && r.codeOnPayment && <> <Link className="mn-link" to={searchLink('payments', r.mpesaCode, undefined)} state={state}>See that payment</Link></>}</strong>}
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
            {acting?.action === 'approve' && <ApproveReportWindow report={acting.report} onClose={close} onDone={done} />}
            {acting?.action === 'reject' && (
                <ConfirmWindow
                    title="Reject this report?"
                    body="Nothing is recorded, and it stays unpaid. The rider is sent your reason and can send a new report."
                    facts={[['Who', senderName(acting.report)], ['For', reportedFor(acting.report)], ['M-Pesa code', acting.report.mpesaCode], ['Amount', kes(acting.report.amountKes)]]}
                    reason={{ label: 'Reason, sent to the rider', maxLength: 300 }}
                    confirmLabel="Reject and send"
                    keepLabel="Leave it"
                    danger
                    onConfirm={reason => adminApi.payments.rejectReport(acting.report.id, reason)}
                    onDone={() => done('Report rejected. The rider is told why.')}
                    onClose={close}
                />
            )}
        </section>
    );
}
