import { useCallback, useState } from 'react';
import { LuBan, LuCircleCheck, LuCircleX, LuKeyRound, LuPencil, LuUserPlus } from 'react-icons/lu';
import type { AdminAccount, AdminInviteRow } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useLoad } from '../hooks/useLoad';
import { ROLE_LABELS, hasRole, type AdminRole } from '../roles';
import { Button, IconButton } from '../ui/Button';
import ConfirmWindow from '../ui/ConfirmWindow';
import { ErrorBanner, TableMessage } from '../ui/Feedback';
import { dayTime } from '../ui/format';
import Notice from '../ui/Notice';
import PageHeader from '../ui/PageHeader';
import { StatusPill } from '../ui/StatusPill';
import { useAdminShell } from '../useAdminShell';
import { InviteWindow, RoleWindow } from './AdminWindows';

const roleWord = (role: string) => ROLE_LABELS[role as AdminRole] ?? role;

type Acting = { kind: 'invite' } | { kind: 'role' | 'switch' | 'reset'; account: AdminAccount } | { kind: 'withdraw'; invite: AdminInviteRow };

/** Super admins invite admins, change roles, and disable or re-enable accounts. */
export default function AdminsPage() {
    const { admin } = useAdminShell();
    if (!hasRole(admin, 'super_admin')) return <><PageHeader title="Admins" /><p className="ov-none">Only a super admin can manage admins.</p></>;
    return <Accounts myId={admin?.id} />;
}

function Accounts({ myId }: { myId: string | undefined }) {
    const list = useLoad(() => adminApi.admins.list(), 'admins', 'Failed to load admins');
    const [acting, setActing] = useState<Acting | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const closeNotice = useCallback(() => setNotice(null), []);

    const admins = list.data?.admins ?? [];
    const invites = list.data?.invites ?? [];
    const active = admins.filter(a => !a.disabledAt).length;
    const close = () => setActing(null);
    const done = (message: string) => { close(); setNotice(message); list.reload(); };

    return (
        <>
            {list.error && <ErrorBanner message={list.error} onAction={list.reload} />}
            <PageHeader title="Admins" actions={<Button kind="main" onClick={() => setActing({ kind: 'invite' })}><LuUserPlus aria-hidden /> Invite an admin</Button>} />

            <section className="ov-panel" aria-labelledby="am-list">
                <div className="ov-head"><h2 id="am-list">Who can sign in</h2>{list.data && <span>{active} active{admins.length > active && `, ${admins.length - active} disabled`}</span>}</div>
                <div className={`rg-list${list.loading ? ' is-loading' : ''}`} aria-busy={list.loading}>
                    <table className="ad-table mn-table">
                        <thead>
                            <tr>
                                <th className="ad-th">Name</th>
                                <th className="ad-th">Email</th>
                                <th className="ad-th">Role</th>
                                <th className="ad-th">Last signed in</th>
                                <th className="ad-th">Status</th>
                                <th className="ad-th" aria-label="Actions" />
                            </tr>
                        </thead>
                        <tbody>
                            {admins.length === 0 && <TableMessage colSpan={6}>{list.error ? 'The list could not be loaded.' : 'Loading…'}</TableMessage>}
                            {admins.map(a => (
                                <tr key={a.id} className="ad-tr">
                                    <td className="ad-td mn-who" title={a.name}>{a.disabledAt ? <span className="mn-name am-off">{a.name}</span> : <button type="button" className="mn-name" onClick={() => setActing({ kind: 'role', account: a })}>{a.name}{a.id === myId && ' (you)'}</button>}</td>
                                    <td className="ad-td mn-for" title={a.email}><a className="mn-link" href={`mailto:${a.email}`}>{a.email}</a></td>
                                    <td className="ad-td mn-code">{roleWord(a.role)}</td>
                                    <td className="ad-td mn-date">{a.lastLogin ? dayTime(a.lastLogin) : 'Never'}</td>
                                    <td className="ad-td mn-status"><StatusPill status={a.disabledAt ? 'DISABLED' : 'ACTIVE'} /></td>
                                    <td className="ad-td mn-acts">
                                        <span className="ui-icons">
                                            {!a.disabledAt && <IconButton label={`Change the role of ${a.name}`} tip="Change role" onClick={() => setActing({ kind: 'role', account: a })}><LuPencil aria-hidden /></IconButton>}
                                            {!a.disabledAt && <IconButton label={`Send ${a.name} a password link`} tip="Send a password link" onClick={() => setActing({ kind: 'reset', account: a })}><LuKeyRound aria-hidden /></IconButton>}
                                            {a.disabledAt
                                                ? <IconButton label={`Enable ${a.name}`} tip="Enable" onClick={() => setActing({ kind: 'switch', account: a })}><LuCircleCheck aria-hidden /></IconButton>
                                                : <IconButton label={`Disable ${a.name}`} tip="Disable" danger onClick={() => setActing({ kind: 'switch', account: a })}><LuBan aria-hidden /></IconButton>}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {invites.length > 0 && (
                <section className="ov-panel" aria-labelledby="am-waiting">
                    <div className="ov-head"><h2 id="am-waiting">Waiting invites</h2><span>Invite the same email again to send a new link</span></div>
                    <div className="rg-list">
                        <table className="ad-table mn-table">
                            <thead>
                                <tr>
                                    <th className="ad-th">Name</th>
                                    <th className="ad-th">Email</th>
                                    <th className="ad-th">Role</th>
                                    <th className="ad-th">Link works until</th>
                                    <th className="ad-th" aria-label="Actions" />
                                </tr>
                            </thead>
                            <tbody>
                                {invites.map(i => (
                                    <tr key={i.id} className="ad-tr">
                                        <td className="ad-td mn-who" title={i.name}><span className="mn-name am-off">{i.name}</span></td>
                                        <td className="ad-td mn-for" title={i.email}><a className="mn-link" href={`mailto:${i.email}`}>{i.email}</a></td>
                                        <td className="ad-td mn-code">{roleWord(i.role)}</td>
                                        <td className="ad-td mn-date">{dayTime(i.expiresAt)}</td>
                                        <td className="ad-td mn-acts"><span className="ui-icons"><IconButton label={`Withdraw the invite to ${i.email}`} tip="Withdraw" danger onClick={() => setActing({ kind: 'withdraw', invite: i })}><LuCircleX aria-hidden /></IconButton></span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {acting?.kind === 'invite' && <InviteWindow onClose={close} onDone={done} />}
            {acting?.kind === 'role' && <RoleWindow account={acting.account} you={acting.account.id === myId} onClose={close} onDone={done} />}
            {acting?.kind === 'switch' && <SwitchWindow account={acting.account} you={acting.account.id === myId} onClose={close} onDone={done} />}
            {acting?.kind === 'reset' && (
                <ConfirmWindow
                    title={`Send ${acting.account.name} a password link?`}
                    body={`An email goes to ${acting.account.email} with a link to set a new password. It works once, for 2 hours. The old password works until they do.`}
                    confirmLabel="Send the link"
                    keepLabel="Not now"
                    onConfirm={() => adminApi.admins.sendResetLink(acting.account.id)}
                    onDone={() => done(`Password link sent to ${acting.account.email}.`)}
                    onClose={close}
                />
            )}
            {acting?.kind === 'withdraw' && (
                <ConfirmWindow
                    danger
                    title="Withdraw this invite?"
                    body="The link in their email stops working straight away."
                    names={[{ name: acting.invite.name, note: roleWord(acting.invite.role) }]}
                    confirmLabel="Withdraw invite"
                    keepLabel="Keep it"
                    onConfirm={() => adminApi.admins.revokeInvite(acting.invite.id)}
                    onDone={() => done(`Invite to ${acting.invite.email} withdrawn.`)}
                    onClose={close}
                />
            )}
            <Notice message={notice} onClose={closeNotice} />
        </>
    );
}

/** Disables an account, or brings it back. */
function SwitchWindow({ account: a, you, onClose, onDone }: { account: AdminAccount; you: boolean; onClose: () => void; onDone: (message: string) => void }) {
    const off = !!a.disabledAt;
    return (
        <ConfirmWindow
            danger={!off}
            title={off ? `Enable ${a.name}?` : `Disable ${a.name}?`}
            body={off ? 'They can sign in again with their old password.' : `${you ? 'This is your own account. You' : 'They'} are signed out at once and cannot sign in until a super admin enables the account again.`}
            names={[{ name: a.name, note: roleWord(a.role) }]}
            confirmLabel={off ? 'Enable' : 'Disable'}
            keepLabel="Leave it"
            onConfirm={() => adminApi.admins.update(a.id, { disabled: !off })}
            onDone={() => onDone(`${a.name} ${off ? 'enabled' : 'disabled'}.`)}
            onClose={onClose}
        />
    );
}
