import type { AdminRegistration } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import ConfirmWindow from '../ui/ConfirmWindow';
import { fullName } from './registrationFields';
import { cancelRiderWords } from './riderChanges';

interface Props {
    reg: AdminRegistration;
    /** The others in the entry, who keep their places. */
    others: number;
    onClose: () => void;
    /** `removed`: the rider is gone, and so is their page. */
    onDone: (message: string, removed: boolean) => void;
}

/** Cancels one rider of a team or family; the others ride on. */
export default function CancelRiderWindow({ reg, others, onClose, onDone }: Props) {
    const name = fullName(reg);
    let removed = false;
    return (
        <ConfirmWindow
            danger
            reason
            title={`Cancel only ${name}?`}
            body={cancelRiderWords(name, reg.status, others)}
            names={[{ name, note: reg.bibNumber ? `Bib ${reg.bibNumber}` : undefined }]}
            confirmLabel="Cancel this rider"
            keepLabel="Keep the rider"
            onConfirm={async reason => { ({ removed } = await adminApi.registrations.cancelRider(reg.id, reason)); }}
            onDone={() => onDone(removed ? `${name} taken off the entry.` : `${name} cancelled.`, removed)}
            onClose={onClose}
        />
    );
}
