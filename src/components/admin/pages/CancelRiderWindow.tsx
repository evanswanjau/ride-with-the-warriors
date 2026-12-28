import type { AdminRegistration } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import ConfirmWindow from '../ui/ConfirmWindow';
import { fullName } from './registrationFields';

interface Props {
    reg: AdminRegistration;
    /** The others in the entry, who keep their places. */
    others: number;
    onClose: () => void;
    onDone: (message: string) => void;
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
            body={`${name} loses their place. ${others === 1 ? 'The other rider keeps theirs.' : `The other ${others} riders keep theirs.`} They are told by SMS and email. Money they paid for themselves is not sent back by this: it waits in Payments, under To sort out.`}
            names={[{ name, note: reg.bibNumber ? `Bib ${reg.bibNumber}` : undefined }]}
            confirmLabel="Cancel this rider"
            keepLabel="Keep the rider"
            onConfirm={async reason => { ({ removed } = await adminApi.registrations.cancelRider(reg.id, reason)); }}
            onDone={() => onDone(removed ? `${name} taken off the entry.` : `${name} cancelled.`)}
            onClose={onClose}
        />
    );
}
