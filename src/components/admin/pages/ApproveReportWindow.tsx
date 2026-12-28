import { useState, type FormEvent } from 'react';
import type { PaymentReport } from '../../../adminTypes';
import { cleanCode, codeMistake, parseKes } from '../../../utils/moneyInput';
import { adminApi } from '../api/adminApi';
import { useSave } from '../hooks/useSave';
import { Button } from '../ui/Button';
import Facts from '../ui/Facts';
import { ErrorBanner } from '../ui/Feedback';
import { TextField } from '../ui/Field';
import { kes } from '../ui/format';
import Window from '../ui/Window';
import { amountWords, savedWords } from './moneyProblems';
import { anyAmount, reportWarning, reportedFor, senderName } from './reportWords';

interface Props {
    report: PaymentReport;
    onClose: () => void;
    onDone: (message: string) => void;
}

/** Records the payment a rider told us about, with the code and amount as the statement has them. */
export default function ApproveReportWindow({ report, onClose, onDone }: Props) {
    const [code, setCode] = useState(report.mpesaCode);
    const [amount, setAmount] = useState(report.amountKes.toLocaleString());
    const [tried, setTried] = useState(false);
    const { busy, error, save } = useSave('The payment could not be recorded. The report is still open: please try again.');

    const amountKes = parseKes(amount);
    const wrongCode = codeMistake(code);
    // Said of the rider's own code only: another one is checked when it is saved.
    const warning = (cleanCode(code) === report.mpesaCode ? reportWarning(report) : null) ?? amountWords(amountKes, report.dueKes ?? undefined, anyAmount(report));

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (!amountKes || wrongCode) return;
        let problem: string | null | undefined;
        save(async () => { problem = (await adminApi.payments.approveReport(report.id, { mpesaCode: cleanCode(code), amountKes })).payment?.problem; },
            () => onDone(savedWords(amountKes, problem)));
    };

    return (
        <Window small title="Approve this payment" sub={reportedFor(report)} person={senderName(report)} busy={busy} onClose={onClose}>
            <form onSubmit={submit} noValidate>
                <p><b>Check the code on the M-Pesa or DTB statement first.</b> If the statement says something else, correct it here.</p>
                <Facts facts={[['Who', senderName(report)], ['To be paid', report.dueKes == null ? 'Not known' : kes(report.dueKes)], ['Paid from', report.phone], ...(report.note ? [['Note', report.note] as const] : [])]} />
                <TextField label="M-Pesa code" value={code} onChange={e => setCode(e.target.value)} maxLength={20} autoCapitalize="characters" error={tried ? wrongCode : null} />
                <TextField label="Amount received, KES" inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value)} error={tried && !amountKes ? 'Enter whole shillings, like 2000.' : null} />
                {warning ? <div className="cm-warn is-wide">{warning}</div> : <p>It becomes paid, and the rider gets the usual confirmation.</p>}
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button kind="quiet" disabled={busy} onClick={onClose}>Close</Button>
                    <Button kind="main" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Approve payment'}</Button>
                </div>
            </form>
        </Window>
    );
}
