import { useState, type FormEvent } from 'react';
import type { AdminRegistration } from '../../../adminTypes';
import { can } from '../access';
import { adminApi } from '../api/adminApi';
import { useLoad } from '../hooks/useLoad';
import { useSave } from '../hooks/useSave';
import Avatar from '../ui/Avatar';
import { Button } from '../ui/Button';
import { ErrorBanner } from '../ui/Feedback';
import { TextField } from '../ui/Field';
import { kes } from '../ui/format';
import Window from '../ui/Window';
import { useAdminShell } from '../useAdminShell';
import { fullName, roleInEntry } from './registrationFields';
import { reasonMistake } from './riderForm';

interface Props {
    reg: AdminRegistration;
    onClose: () => void;
    onDone: (message: string) => void;
}

/** Cancels the whole entry: names everyone who loses their place, says the money stays, and asks why. */
export default function CancelEntryWindow({ reg, onClose, onDone }: Props) {
    const { data, error: loadError, reload } = useLoad(() => adminApi.registrations.one(reg.id), reg.id, 'Could not load the riders of this entry');
    const [reason, setReason] = useState('');
    const [tried, setTried] = useState(false);
    const { busy, error, save } = useSave('Could not cancel the entry');

    const riders = data?.entry.riders.filter(r => r.status !== 'CANCELLED') ?? [];
    const group = reg.type === 'team' ? 'team' : reg.type === 'family' ? 'family' : 'entry';
    const together = riders.length > 1;
    const who = reg.teamName || (group === 'family' ? 'The family' : 'The entry');
    const paid = data?.entry.paidKes ?? 0;
    /** Without Money the page has no amounts, so it cannot say what was paid. */
    const seesMoney = can(useAdminShell().admin, 'money');

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (reasonMistake(reason)) return;
        save(() => adminApi.registrations.cancel(reg.id, reason.trim()), () => onDone(together ? `${riders.length} riders cancelled.` : `${fullName(reg)} cancelled.`));
    };

    return (
        <Window small busy={busy} onClose={onClose}
            title={group === 'entry' ? 'Cancel this entry?' : `Cancel the whole ${group}?`}
            sub={!data ? undefined : together ? `${who} loses all ${riders.length} places.` : `${fullName(reg)} loses their place.`}>
            <form onSubmit={submit} noValidate>
                {loadError ? <ErrorBanner message={loadError} onAction={reload} /> : !data ? <p>Loading the riders…</p> : (
                    <ul className="ui-people is-boxed">
                        {riders.map(r => <li key={r.id}><Avatar name={fullName(r)} /><b>{fullName(r)}</b><span>{roleInEntry(r)}</span></li>)}
                    </ul>
                )}
                {data && <p>{!seesMoney ? 'If something was paid, cancelling does not send it back. Someone with Money decides on it.' : paid > 0 ? `${together ? `The ${group} has` : `${fullName(reg)} has`} paid ${kes(paid)}. Cancelling does not send it back: it waits in Payments, under To sort out.` : 'Nothing has been paid for this entry.'} {together ? 'They are' : 'The rider is'} told by SMS and email.</p>}
                <TextField wide label="Reason" value={reason} onChange={e => setReason(e.target.value)} maxLength={500} placeholder="Why is this entry being cancelled?" error={tried ? reasonMistake(reason) : null} />
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button disabled={busy} onClick={onClose}>Keep the {group}</Button>
                    <Button kind="danger" type="submit" disabled={busy || !data}>{busy ? 'Cancelling…' : together ? `Cancel ${riders.length} riders` : 'Cancel entry'}</Button>
                </div>
            </form>
        </Window>
    );
}
