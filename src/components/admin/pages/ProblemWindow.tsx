import { useState, type FormEvent } from 'react';
import type { AdminPayment } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useSave } from '../hooks/useSave';
import { Button } from '../ui/Button';
import Facts, { type Fact } from '../ui/Facts';
import { ErrorBanner } from '../ui/Feedback';
import { ChoiceField, TextField } from '../ui/Field';
import { cap, kes } from '../ui/format';
import Window from '../ui/Window';
import { parseKes } from './moneyInput';
import { problemChoices } from './moneyProblems';
import { THING } from './ResolvePaymentWindow';

interface Props {
    payment: AdminPayment;
    onClose: () => void;
    onDone: (message: string) => void;
}

/** Closes money that could not do its job: paid twice, for something cancelled, too little or too much. */
export default function ProblemWindow({ payment: p, onClose, onDone }: Props) {
    const [action, setAction] = useState<'refunded' | 'ok'>('refunded');
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const [tried, setTried] = useState(false);
    const { busy, error, save } = useSave('The decision could not be saved. Please try again.');

    const choices = problemChoices(p.problem ?? '', p.paidFor ? THING[p.paidFor] : 'item');
    const back = action === 'refunded';
    const asks = back && choices.asksAmount;
    const amountKes = parseKes(amount);
    const wrongAmount = !asks ? null : !amountKes ? 'Enter whole shillings, like 500.' : amountKes > p.amount ? `Only ${kes(p.amount)} came in.` : null;
    const wrongNote = note.trim().length < 3 ? 'Write what was done.' : null;
    const who = p.payer ? cap(p.payer.name) : p.phone ?? 'Unknown payer';
    const facts: Fact[] = [
        ['What is wrong', p.reason ?? 'Waits for a decision'],
        ['Received', kes(p.amount)],
        ...(p.mpesaReceiptNumber ? [['M-Pesa code', p.mpesaReceiptNumber]] as Fact[] : []),
    ];

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (wrongAmount || wrongNote) return;
        save(() => adminApi.payments.problem(p.id, { action, note: note.trim(), ...(asks && amountKes ? { amountKes } : {}) }),
            () => onDone(back ? `${kes(asks ? amountKes : p.amount)} noted as given back.` : 'Payment closed.'));
    };

    return (
        <Window small title="Decide on this payment" sub={who} person={who} busy={busy} onClose={onClose}>
            <form onSubmit={submit} noValidate>
                <Facts facts={facts} />
                <ChoiceField wide label="What to do" value={action} options={[['refunded', 'Money given back'], ['ok', choices.ok]]} onChange={v => setAction(v as typeof action)} />
                <p>{back ? choices.refundBody : choices.okBody}</p>
                {asks && <TextField wide label="Amount given back, KES" inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value)} error={tried ? wrongAmount : null} />}
                <TextField wide label="Note" value={note} onChange={e => setNote(e.target.value)} maxLength={500} placeholder={back ? 'For example, sent by M-Pesa, with the code' : 'For example, agreed with the rider'} error={tried ? wrongNote : null} />
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button kind="quiet" disabled={busy} onClick={onClose}>Decide later</Button>
                    <Button kind="main" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save decision'}</Button>
                </div>
            </form>
        </Window>
    );
}
