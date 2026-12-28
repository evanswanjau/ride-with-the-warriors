import { useState, type FormEvent } from 'react';
import type { AdminBikeHire, BikeHireStatus } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useSave } from '../hooks/useSave';
import { Button } from '../ui/Button';
import ConfirmWindow from '../ui/ConfirmWindow';
import { ErrorBanner } from '../ui/Feedback';
import { ChoiceField } from '../ui/Field';
import Window from '../ui/Window';
import { HIRE_WORDS } from './bikeHireWords';
import { fullName } from './registrationFields';

interface Props {
    hire: AdminBikeHire;
    onClose: () => void;
    onDone: (message: string) => void;
}

const STATUSES = Object.entries(HIRE_WORDS);

/** The hire is paid but the ride is not, or the entry was cancelled: ask before a bike goes out. */
export function HandOverUnpaidWindow({ hire, onClose, onDone }: Props) {
    const { registration: r } = hire;
    return (
        <ConfirmWindow
            title="Hand over the bike anyway?"
            body={r.status === 'CANCELLED' ? 'This rider paid for the bike, but their entry was cancelled.' : 'This rider paid for the bike, but their entry is not paid yet.'}
            names={[{ name: fullName(r), note: r.phoneNumber ?? undefined }]}
            confirmLabel="Hand over"
            keepLabel="Keep the bike"
            onConfirm={() => adminApi.bikeHires.setStatus(hire.id, 'COLLECTED')}
            onDone={() => onDone(`Bike handed over to ${fullName(r)}.`)}
            onClose={onClose}
        />
    );
}

/** Puts a mistake right: any status, forwards or back. */
export function ChangeHireWindow({ hire, money, onClose, onDone }: Props & { /** Only then can it go back to not paid. */ money: boolean }) {
    const [status, setStatus] = useState<BikeHireStatus>(hire.status);
    const { busy, error, save } = useSave('Could not save the status');

    const submit = (e: FormEvent) => {
        e.preventDefault();
        save(() => adminApi.bikeHires.setStatus(hire.id, status), () => onDone('Status saved.'));
    };

    return (
        <Window small title="Change bike hire status" sub={fullName(hire.registration)} person={fullName(hire.registration)} busy={busy} onClose={onClose}>
            <form onSubmit={submit} noValidate>
                <ChoiceField wide label="Status" value={status} options={STATUSES.filter(([s]) => money || s !== 'PENDING')} onChange={v => setStatus(v as BikeHireStatus)} />
                <p>Check-in shows the bike as given while it is collected or returned. {!money ? '' : hire.status === 'PENDING' ? 'Any other status than unpaid also records the price as cash received. If it was paid by M-Pesa or bank, close this and use Record payment.' : 'Back to unpaid also takes away the cash that was recorded when the status was changed by hand. No money is sent back.'}</p>
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button kind="quiet" disabled={busy} onClick={onClose}>Close</Button>
                    <Button kind="main" type="submit" disabled={busy || status === hire.status}>{busy ? 'Saving…' : 'Save status'}</Button>
                </div>
            </form>
        </Window>
    );
}
