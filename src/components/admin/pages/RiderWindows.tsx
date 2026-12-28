import { useState, type FormEvent } from 'react';
import type { AdminRegistration, EntryDetail } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useLoad } from '../hooks/useLoad';
import { useSave } from '../hooks/useSave';
import Avatar from '../ui/Avatar';
import { Button } from '../ui/Button';
import { ErrorBanner } from '../ui/Feedback';
import { ChoiceField, TextField } from '../ui/Field';
import { kes } from '../ui/format';
import SearchBox from '../ui/SearchBox';
import Window from '../ui/Window';
import { fullName } from './registrationFields';
import { HAS_PLACE } from './registrationFilters';
import { reasonMistake } from './riderForm';

interface Props {
    reg: AdminRegistration;
    onClose: () => void;
    onDone: (message: string) => void;
}

const STATUSES = [['UNPAID', 'Not paid'], ['PAID', 'Paid'], ['CONFIRMED', 'Confirmed by hand'], ['COMPLEMENTARY', 'Free entry']] as const;

/** Sets how the entry has its place. Cancelling is not here: it has its own window. */
export function StatusWindow({ reg, entry, onClose, onDone }: Props & { entry: EntryDetail }) {
    const [status, setStatus] = useState(reg.status);
    const [reason, setReason] = useState('');
    const [tried, setTried] = useState(false);
    const { busy, error, save } = useSave('Could not save the status');
    const together = entry.riders.length > 1;
    const newPlace = HAS_PLACE.includes(status) && !HAS_PLACE.includes(reg.status);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (reasonMistake(reason)) return;
        save(() => adminApi.registrations.setStatus(reg.id, status, reason.trim()), () => onDone('Status saved.'));
    };

    return (
        <Window title="Change status" sub={together ? `Changes all ${entry.riders.length} riders in the ${entry.type}.` : fullName(reg)} busy={busy} onClose={onClose}>
            <form onSubmit={submit} noValidate>
                <ChoiceField wide label="Status" value={status} options={STATUSES} onChange={setStatus} />
                {newPlace && <p>{together ? 'The riders get their bibs and a confirmation message.' : 'The rider gets a bib and a confirmation message.'}</p>}
                <TextField wide label="Reason" value={reason} onChange={e => setReason(e.target.value)} maxLength={500} placeholder="For example, paid in cash at the office" error={tried ? reasonMistake(reason) : null} />
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button kind="quiet" disabled={busy} onClick={onClose}>Close</Button>
                    <Button kind="main" type="submit" disabled={busy || status === reg.status}>{busy ? 'Saving…' : 'Save status'}</Button>
                </div>
            </form>
        </Window>
    );
}

/** One line per team or family among the riders found. */
function entriesOf(riders: AdminRegistration[], ownEntry: string | null) {
    const seen = new Map<string, AdminRegistration>();
    for (const r of riders) if (r.registrationGroupId && r.registrationGroupId !== ownEntry && !seen.has(r.registrationGroupId)) seen.set(r.registrationGroupId, r);
    return [...seen.values()];
}

/** Moves a rider to another team or family, found by its name or anyone in it. */
export function MoveRiderWindow({ reg, entry, onClose, onDone }: Props & { entry: EntryDetail }) {
    const [search, setSearch] = useState('');
    const [target, setTarget] = useState<AdminRegistration | null>(null);
    const [reason, setReason] = useState('');
    const [tried, setTried] = useState(false);
    const { busy, error, save } = useSave('Could not move the rider');
    const paid = HAS_PLACE.includes(reg.status);
    // Only entries the rider can join: same year, circuit and kind, and paid when the rider is.
    const query = { year: reg.eventYear, type: reg.type, circuitId: reg.circuitId, status: paid ? HAS_PLACE.join(',') : 'UNPAID', search: search.trim(), limit: 60 };
    const ready = search.trim().length >= 2;
    const found = useLoad(() => (ready ? adminApi.registrations.list(query) : Promise.resolve(null)), JSON.stringify(query), 'Could not search');
    const entries = ready ? entriesOf(found.data?.registrations ?? [], entry.id) : [];
    const nameOf = (r: AdminRegistration) => r.teamName || `${fullName(r)}'s family`;

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (!target || reasonMistake(reason)) return;
        save(() => adminApi.registrations.move(reg.id, target.id, reason.trim()), () => onDone(`${fullName(reg)} moved to ${nameOf(target)}.`));
    };

    if (reg.isCaptain) {
        return (
            <Window small title={`${fullName(reg)} is the captain`} sub="A captain cannot be moved to another team. The other riders can." onClose={onClose}>
                <div className="ui-win-end"><Button onClick={onClose}>Close</Button></div>
            </Window>
        );
    }

    return (
        <Window small title={`Move ${fullName(reg)}`} sub="The bib and amount stay the same." busy={busy} onClose={onClose}>
            <form onSubmit={submit} noValidate>
                {target ? (
                    <ul className="ui-people is-boxed"><li><Avatar name={nameOf(target)} /><b>{nameOf(target)}</b><span><button type="button" className="ui-clear" onClick={() => setTarget(null)}>Choose another</button></span></li></ul>
                ) : (
                    <div className="ui-field is-wide rd-move">
                        <SearchBox autoFocus label={`Find the other ${reg.type}`} value={search} onSearch={setSearch} placeholder={reg.type === 'team' ? 'Team name, or a rider in it' : 'A rider in the other family'} />
                        {ready && (
                            <div className="rd-found" aria-live="polite">
                                {found.error ? <p>{found.error}</p>
                                    : entries.length === 0 ? <p>{found.loading ? 'Searching…' : `No other ${paid ? 'paid' : 'unpaid'} ${reg.type} on this circuit matches.`}</p>
                                        : entries.map(r => <button key={r.id} type="button" className="ui-pop-row" onClick={() => setTarget(r)}><Avatar name={nameOf(r)} /><span><b>{nameOf(r)}</b><small>{fullName(r)}{r.isCaptain ? ', captain' : ''}</small></span></button>)}
                            </div>
                        )}
                        {tried && !target && <small role="alert">Choose the {reg.type} to move to.</small>}
                    </div>
                )}
                <TextField wide label="Reason" value={reason} onChange={e => setReason(e.target.value)} maxLength={500} placeholder="For example, rider changed teams" error={tried ? reasonMistake(reason) : null} />
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button kind="quiet" disabled={busy} onClick={onClose}>Close</Button>
                    <Button kind="main" type="submit" disabled={busy}>{busy ? 'Moving…' : 'Move rider'}</Button>
                </div>
            </form>
        </Window>
    );
}

/** Notes money given back. It sends nothing: the refund itself is made outside this site. */
export function RefundNoteWindow({ reg, onClose, onDone }: Omit<Props, 'reg'> & { reg: { id: string } }) {
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const [tried, setTried] = useState(false);
    const { busy, error, save } = useSave('Could not save the note');
    const kesAmount = amount.trim() ? Number(amount.replaceAll(',', '')) : null;
    const wrongAmount = kesAmount !== null && !(Number.isInteger(kesAmount) && kesAmount >= 0) ? 'Enter whole shillings, like 2000.' : null;
    const wrongNote = note.trim().length < 3 ? 'Write what was done.' : null;

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (wrongAmount || wrongNote) return;
        save(() => adminApi.registrations.addRefundNote(reg.id, note.trim(), kesAmount), () => onDone(kesAmount ? `Refund of ${kes(kesAmount)} noted.` : 'Refund note saved.'));
    };

    return (
        <Window small title="Refund note" sub="Keeps a record only. It does not send money." busy={busy} onClose={onClose}>
            <form onSubmit={submit} noValidate>
                <TextField wide label="Amount given back in KES (optional)" inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value)} error={tried ? wrongAmount : null} />
                <TextField wide label="Note" value={note} onChange={e => setNote(e.target.value)} maxLength={1000} placeholder="For example, sent by M-Pesa, with the code" error={tried ? wrongNote : null} />
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button kind="quiet" disabled={busy} onClick={onClose}>Close</Button>
                    <Button kind="main" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save note'}</Button>
                </div>
            </form>
        </Window>
    );
}
