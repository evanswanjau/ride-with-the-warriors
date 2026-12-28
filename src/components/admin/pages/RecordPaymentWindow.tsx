import { useState, type FormEvent, type ReactNode } from 'react';
import type { PaidItem } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useSave } from '../hooks/useSave';
import { Button } from '../ui/Button';
import { ErrorBanner } from '../ui/Feedback';
import { ChoiceField, TextField } from '../ui/Field';
import Window from '../ui/Window';
import { cleanCode, codeMistake, parseKes } from '../../../utils/moneyInput';
import { amountWords, savedWords } from './moneyProblems';

const WAYS = [['MPESA', 'M-Pesa'], ['CASH', 'Cash'], ['BANK', 'Bank']] as const;
type Way = (typeof WAYS)[number][0];

interface Props {
    /** Who paid. */
    name: string;
    /** What it pays: "2 raffle tickets". */
    what: string;
    item: PaidItem;
    /** What is still to be paid; left out when it is not known. */
    due?: number;
    /** What to know when `due` is not known. */
    unknown?: string;
    /** Raffle tickets and donations become paid whatever the amount. */
    anyAmount?: boolean;
    /** More to choose, above the amount. */
    children?: ReactNode;
    onClose: () => void;
    onDone: (message: string) => void;
}

/** Records money that came in without a prompt from the site: an M-Pesa code, cash or a bank transfer. */
export default function RecordPaymentWindow({ name, what, item, due, unknown, anyAmount = false, children, onClose, onDone }: Props) {
    const [way, setWay] = useState<Way>('MPESA');
    const [code, setCode] = useState('');
    /** Null until typed: it follows what is due. */
    const [typed, setTyped] = useState<string | null>(null);
    const [note, setNote] = useState('');
    const [tried, setTried] = useState(false);
    const { busy, error, save } = useSave('The payment could not be recorded. Please try again.');

    const amount = typed ?? (due ? due.toLocaleString() : '');
    const amountKes = parseKes(amount);
    const mistakes = {
        code: way === 'MPESA' ? codeMistake(code) : null,
        amount: amountKes ? null : 'Enter whole shillings, like 2000.',
        note: note.trim().length < 3 ? 'Write how you know.' : null,
    };
    const warning = amountWords(amountKes, due, anyAmount) ?? (due === undefined ? unknown : null);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (!amountKes || mistakes.code || mistakes.note) return;
        const money = { amountKes, note: note.trim() };
        let problem: string | null | undefined;
        save(async () => {
            const { payment } = way === 'MPESA' ? await adminApi.payments.match(item, { ...money, mpesaCode: cleanCode(code) })
                : await adminApi.payments.recordCash(item, { ...money, method: way, ...(way === 'BANK' && code.trim() ? { reference: code.trim() } : {}) });
            problem = payment?.problem;
        }, () => onDone(savedWords(amountKes, problem)));
    };

    return (
        <Window small title="Record a payment" sub={`${name}, ${what}`} person={name} busy={busy} onClose={onClose}>
            <form onSubmit={submit} noValidate>
                <ChoiceField wide label="How it was paid" value={way} options={WAYS} onChange={v => { setWay(v as Way); setCode(''); }} />
                {children}
                {way !== 'CASH' && (
                    <TextField label={way === 'MPESA' ? 'M-Pesa code' : 'Bank reference (optional)'} value={code} onChange={e => setCode(e.target.value)} maxLength={way === 'MPESA' ? 20 : 60}
                        autoCapitalize="characters" error={tried ? mistakes.code : null} />
                )}
                <TextField wide={way === 'CASH'} label="Amount received, KES" inputMode="numeric" value={amount} onChange={e => setTyped(e.target.value)} error={tried ? mistakes.amount : null} />
                <TextField wide label="Note" value={note} onChange={e => setNote(e.target.value)} maxLength={500} placeholder={way === 'MPESA' ? 'For example, showed the M-Pesa message' : 'For example, paid at the office'} error={tried ? mistakes.note : null} />
                {warning
                    ? <div className="cm-warn is-wide">{warning}</div>
                    : <p>The payer gets the usual confirmation.</p>}
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button kind="quiet" disabled={busy} onClick={onClose}>Close</Button>
                    <Button kind="main" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Record payment'}</Button>
                </div>
            </form>
        </Window>
    );
}
