import { Link } from 'react-router-dom';
import { LuCircleCheck, LuUndo2 } from 'react-icons/lu';
import type { AdminRaffleTicket } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { searchLink } from '../links';
import type { Back } from '../ui/BackLink';
import { Button } from '../ui/Button';
import ConfirmWindow from '../ui/ConfirmWindow';
import Facts, { type Fact } from '../ui/Facts';
import { cap, dayTime } from '../ui/format';
import { StatusPill } from '../ui/StatusPill';
import Window from '../ui/Window';
import { fullName } from './registrationFields';

export const ticketName = (t: AdminRaffleTicket): string => (t.ticketNumber ? `ticket ${t.ticketNumber}` : 'a ticket without a number');
/** The ticket's payment, or its tries, on Payments. */
export const ticketPayment = (t: AdminRaffleTicket, year: number | undefined): string => searchLink('payments', t.mpesaCode || t.id, year);

interface ViewProps {
    ticket: AdminRaffleTicket;
    year: number | undefined;
    /** Carries the way back to this list. */
    state: { back: Back };
    canChange: boolean;
    onMark: () => void;
    onClose: () => void;
}

/** Everything about one ticket, with its payment and referral code to open. */
export function TicketWindow({ ticket: t, year, state, canChange, onMark, onClose }: ViewProps) {
    const facts: Fact[] = [
        ['Ticket number', t.ticketNumber || 'Given once paid'],
        ['Status', <StatusPill status={t.status} />],
        ['Phone', t.phoneNumber ? <a className="ad-link" href={`tel:${t.phoneNumber}`}>{t.phoneNumber}</a> : 'Not given'],
        ['Email', t.email ? <a className="ad-link" href={`mailto:${t.email}`}>{t.email}</a> : 'Not given'],
        ['ID number', t.idNumber || 'Not given'],
        ['Gender', t.gender ? cap(t.gender) : 'Not given'],
        ['Referral code', t.referralCode ? <Link className="ad-link" to={searchLink('referrals', t.referralCode, year)} state={state}>{t.referralCode}</Link> : 'None'],
        ['Payment', t.hasPayment ? <Link className="ad-link" to={ticketPayment(t, year)} state={state}>{t.mpesaCode || 'See the tries'}</Link> : t.mpesaCode || 'None'],
        ['Bought', dayTime(t.createdAt)],
    ];
    return (
        <Window small title={fullName(t)} person={fullName(t)} sub="Raffle ticket" onClose={onClose}>
            <Facts facts={facts} />
            <div className="ui-win-end">
                <Button kind="quiet" onClick={onClose}>Close</Button>
                {canChange && <Button onClick={onMark}>{t.status === 'PAID' ? <><LuUndo2 aria-hidden /> Mark not paid</> : <><LuCircleCheck aria-hidden /> Mark paid</>}</Button>}
            </div>
        </Window>
    );
}

interface ActionProps {
    ticket: AdminRaffleTicket;
    onClose: () => void;
    onDone: (message: string) => void;
}

/** Turns a ticket's status round, saying what that does and does not do. */
export function MarkTicketWindow({ ticket: t, onClose, onDone }: ActionProps) {
    const paid = t.status === 'PAID';
    return (
        <ConfirmWindow
            title={paid ? 'Mark this ticket not paid?' : 'Mark this ticket paid?'}
            body={paid ? 'It leaves the draw and the printed tickets, and no longer counts as sold. No money is sent back.'
                : `It counts as sold${t.ticketNumber ? '' : ' and gets a ticket number'}. No payment is recorded and no message is sent to the buyer.`}
            names={[{ name: fullName(t), note: t.ticketNumber ?? undefined }]}
            confirmLabel={paid ? 'Mark not paid' : 'Mark paid'}
            keepLabel="Leave it"
            onConfirm={() => adminApi.raffle.setStatus(t.id, paid ? 'UNPAID' : 'PAID')}
            onDone={() => onDone(paid ? 'Ticket marked not paid.' : 'Ticket marked paid.')}
            onClose={onClose}
        />
    );
}

export function DeleteTicketWindow({ ticket: t, onClose, onDone }: ActionProps) {
    return (
        <ConfirmWindow
            danger
            title="Delete this ticket?"
            body={`${fullName(t)} loses ${ticketName(t)} for good. ${t.status === 'PAID' ? 'It has been paid for: deleting does not send the money back.' : 'It has not been paid for.'}`}
            names={[{ name: fullName(t), note: t.ticketNumber ?? undefined }]}
            confirmLabel="Delete ticket"
            keepLabel="Keep the ticket"
            onConfirm={() => adminApi.raffle.remove(t.id)}
            onDone={() => onDone('Ticket deleted.')}
            onClose={onClose}
        />
    );
}
