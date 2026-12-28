import { useState, type ReactNode } from 'react';
import { Sheet } from '../kit';
import type { ReportItem, RiderReport } from '../publicApi';
import { useAuth } from '../context/AuthContext';
import { ReportForm, ReportRejected, ReportSent } from '../register/pay/PaymentReport';
import { REPORT_LINK } from '../register/pay/reportRules';
import { usePortalData } from './PortalData';
import { beingChecked } from './reports';
import { Callout } from './ui';

/**
 * "I paid, but got no confirmation" beside an unpaid item. `children` are its ways to pay: they
 * give way while a report is being checked. `label` names the item for screen readers.
 */
export function ReportPayment({ item, report, label, children }: { item: ReportItem; report?: RiderReport | null; label?: string; children?: ReactNode }) {
    const { account } = useAuth();
    const { reload } = usePortalData();
    const [asking, setAsking] = useState(false);
    if (beingChecked(report)) return <Callout kind="info"><ReportSent compact /></Callout>;
    return (
        <>
            {report && <ReportRejected report={report} />}
            {children}
            <button type="button" className="rp-linkbtn rp-start" aria-label={label && `${REPORT_LINK}: ${label}`} onClick={() => setAsking(true)}>{REPORT_LINK}</button>
            {asking && (
                <Sheet title={REPORT_LINK} onClose={() => setAsking(false)}>
                    <ReportForm
                        item={item} phone={account?.phone}
                        onSent={() => { setAsking(false); void reload(); }}
                        onPaid={() => void reload()}
                        onBack={() => setAsking(false)}
                    />
                </Sheet>
            )}
        </>
    );
}
