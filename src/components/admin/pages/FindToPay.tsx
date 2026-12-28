import { useState } from 'react';
import type { RiderToPay } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useLoad } from '../hooks/useLoad';
import { Button } from '../ui/Button';
import { EmptyState, ErrorBanner } from '../ui/Feedback';
import { kes } from '../ui/format';
import SearchBox from '../ui/SearchBox';
import { StatusPill } from '../ui/StatusPill';
import Window from '../ui/Window';
import RecordPaymentWindow from './RecordPaymentWindow';
import { fullName } from './registrationFields';
import { RefundNoteWindow } from './RiderWindows';

interface Props {
    year: number | undefined;
    onClose: () => void;
    onDone: (message: string) => void;
}

/** Finds a rider to record a payment or a refund note for, for someone who may not open Registrations. */
export default function FindToPay({ year, onClose, onDone }: Props) {
    const [search, setSearch] = useState('');
    const [chosen, setChosen] = useState<{ kind: 'entry' | 'bike' | 'refund'; rider: RiderToPay } | null>(null);
    const q = search.trim();
    const ready = q.length >= 2;
    const found = useLoad(() => (ready ? adminApi.payments.findRiders(q, year) : Promise.resolve({ riders: [] as RiderToPay[] })), `${year}|${q}`, 'Could not search');
    const riders = ready ? found.data?.riders ?? [] : [];

    if (chosen) {
        const { kind, rider: r } = chosen;
        const back = () => setChosen(null);
        if (kind === 'refund') return <RefundNoteWindow reg={r} onClose={back} onDone={onDone} />;
        if (kind === 'bike') return <RecordPaymentWindow name={fullName(r)} what="hire bike" item={{ bikeHireId: r.bike!.id }} due={r.bike!.amountKes} onClose={back} onDone={onDone} />;
        return <RecordPaymentWindow name={fullName(r)} what={r.due!.share ? 'their own share of the team' : r.teamName ? `the whole of ${r.teamName}` : 'the whole entry'} item={{ registrationId: r.id }} due={r.due!.amountKes} onClose={back} onDone={onDone} />;
    }

    return (
        <Window title="Find a rider" sub="To record a payment or a refund note." onClose={onClose}>
            <form onSubmit={e => e.preventDefault()}>
                <div className="ui-field is-wide"><SearchBox autoFocus label="Find a rider" value={search} onSearch={setSearch} placeholder="Name, bib, phone or team" /></div>
                {found.error && <ErrorBanner message={found.error} onAction={found.reload} />}
                <ul className="ui-people is-wide fp-list" aria-busy={found.loading} aria-live="polite">
                    {riders.map(r => (
                        <li key={r.id}>
                            <span className="fp-who"><b>{fullName(r)}</b><small>{[r.bibNumber && `Bib ${r.bibNumber}`, r.teamName].filter(Boolean).join(', ')}</small></span>
                            <StatusPill status={r.status} />
                            <span className="fp-acts">
                                {r.due && <Button kind="main" aria-label={`Record ${kes(r.due.amountKes)} of ${fullName(r)}`} onClick={() => setChosen({ kind: 'entry', rider: r })}>Record {kes(r.due.amountKes)}{r.due.share && ', own share'}</Button>}
                                {r.bike && <Button kind="main" aria-label={`Record the hire bike of ${fullName(r)}`} onClick={() => setChosen({ kind: 'bike', rider: r })}>Hire bike {kes(r.bike.amountKes)}</Button>}
                                <Button aria-label={`Refund note for ${fullName(r)}`} onClick={() => setChosen({ kind: 'refund', rider: r })}>Refund note</Button>
                            </span>
                        </li>
                    ))}
                </ul>
                {riders.length === 10 && <p>The first 10. Type more of the name for the others.</p>}
                {!riders.length && !found.error && <EmptyState>{!ready ? 'Type at least 2 letters or digits.' : found.loading ? 'Searching…' : `No rider matches “${q}”.`}</EmptyState>}
                <div className="ui-win-end"><Button kind="quiet" onClick={onClose}>Close</Button></div>
            </form>
        </Window>
    );
}
