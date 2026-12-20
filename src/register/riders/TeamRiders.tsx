/**
 * Team entry: the captain names the team, rides on it, and invites the other members by phone
 * or email. Each member opens their link (/join/<token>), logs in and fills in their own
 * details; the captain sees who has joined and pays once everyone is in.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useCurrentEvent } from '../../hooks/useCurrentEvent';
import { Chip, TagButton } from '../../kit';
import { entriesApi, meApi, type InviteMember, type PastEntry, type TeamInvite } from '../../publicApi';
import { useDraft } from '../DraftContext';
import { fullName, headerChange, isKenyanPhone } from '../fields';
import { Card, LinkButton, TextField } from '../ui';
import { usePendingForm } from './pendingForms';
import { AddRider, RiderCard } from './RiderCard';
import { SavedRiders } from './SavedRiders';
import { useAddMyself } from './useAddMyself';
import { useOwnForm } from './useOwnForm';
import { useSavedRiders } from './useSavedRiders';

function TeamName() {
    const { draft, save, busy } = useDraft();
    const [name, setName] = useState(draft?.teamName ?? '');
    const saved = (draft?.teamName ?? '') === name.trim();
    const form = useRef<HTMLFormElement>(null);
    const run = async () => !!draft && await save(() => entriesApi.saveHeader(headerChange(draft, { teamName: name.trim() || null }))) !== null;
    const submit = (e: FormEvent) => {
        e.preventDefault();
        void run();
    };
    usePendingForm(form, () => !saved && name.trim() !== '', run);
    return (
        <Card label="Team name">
            <form ref={form} className="r27-stack" onSubmit={submit}>
                <TextField label="Team name" value={name} onChange={setName} placeholder="e.g. Rift Riders" required />
                <div className="r27-actions">
                    <TagButton type="submit" variant="outline" disabled={busy || saved || !name.trim()}>{saved && name ? 'Saved' : 'Save team name'}</TagButton>
                </div>
            </form>
        </Card>
    );
}

/** Last year's teams this account captained, for "Same team as last year". */
function useLastYearsTeams(): PastEntry[] {
    const { event } = useCurrentEvent();
    const [teams, setTeams] = useState<PastEntry[]>([]);
    const year = event ? event.year - 1 : null;
    useEffect(() => {
        if (!year) return;
        let live = true;
        meApi.entries(year)
            .then(r => { if (live) setTeams(r.registrations.filter(e => e.type === 'team' && e.role === 'owner' && e.eventYear === year && e.status !== 'CANCELLED')); })
            .catch(() => undefined);
        return () => { live = false; };
    }, [year]);
    return teams;
}

function InviteRow({ invite }: { invite: TeamInvite }) {
    const { save, busy } = useDraft();
    const name = fullName(invite) || invite.phone || invite.email || 'Member';
    return (
        <li className="r27-row" aria-label={name}>
            <div className="r27-row__main">
                <p className="r27-name">{name}</p>
                <p className="r27-text">{invite.phone ?? invite.email}</p>
            </div>
            <div className="r27-actions">
                {invite.joined ? <Chip>Joined</Chip> : <Chip>{invite.sentAt ? 'Invite sent' : 'Not sent yet'}</Chip>}
                {!invite.joined && invite.sentAt && <LinkButton disabled={busy} onClick={() => void save(() => entriesApi.sendInvites([invite.id]))}>Send again</LinkButton>}
                <LinkButton disabled={busy} label={`Withdraw ${name}`} onClick={() => void save(() => entriesApi.withdrawInvite(invite.id))}>Withdraw</LinkButton>
            </div>
        </li>
    );
}

const blankMember = () => ({ name: '', contact: '' });

const CONTACT_HINT = 'Enter a Kenyan phone number, e.g. 0712 345 678, or an email address.';

/** A phone number the server would refuse; blank rows are not sent, and emails are left to it. */
const isBadPhone = (contact: string) => contact.trim() !== '' && !contact.includes('@') && !isKenyanPhone(contact);

/** "Jane, 0712…" rows → invites; a contact with @ is an email, anything else a phone number. */
function toMember({ name, contact }: { name: string; contact: string }): InviteMember {
    const [firstName = '', ...rest] = name.trim().split(/\s+/);
    const c = contact.trim();
    return { firstName: firstName || null, lastName: rest.join(' ') || null, ...(c.includes('@') ? { email: c } : { phone: c.replace(/\s+/g, '') }) };
}

function Invites() {
    const { draft, save, busy } = useDraft();
    const teams = useLastYearsTeams();
    const [rows, setRows] = useState([blankMember()]);
    const [checked, setChecked] = useState(false);
    const invites = draft?.invites ?? [];
    const unsent = invites.filter(i => !i.sentAt && !i.joined);
    const filled = rows.filter(r => r.contact.trim());

    const form = useRef<HTMLFormElement>(null);

    /** Adds the filled rows as invites; `now` sends them too. False when a row is wrong or the save failed. */
    const add = async (now: boolean): Promise<boolean> => {
        const bad = rows.some(r => isBadPhone(r.contact));
        setChecked(bad);
        if (bad) return false;
        if (!filled.length) return true;
        const ok = await save(() => entriesApi.invite(filled.map(toMember), now)) !== null;
        if (ok) setRows([blankMember()]);
        return ok;
    };
    const send = (e: FormEvent) => {
        e.preventDefault();
        void add(true);
    };
    // Review keeps typed members as invites without sending them: they stay under "Send invites".
    usePendingForm(form, () => filled.length > 0, () => add(false));
    const setRow = (i: number, k: 'name' | 'contact', v: string) => setRows(prev => prev.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

    return (
        <Card label="Team members">
            <p className="r27-title">Team members</p>
            <p className="r27-text">Add each member's phone number or email. They get a link to fill in their own details.</p>
            {invites.length === 0 && teams.map(t => (
                <TagButton key={t.groupId} variant="outline" disabled={busy} onClick={() => void save(() => entriesApi.copyFrom(t.groupId))}>
                    Same team as last year{t.teamName ? `: ${t.teamName}` : ''}
                </TagButton>
            ))}
            {invites.length > 0 && <ul aria-label="Invited members" className="r27-list">{invites.map(i => <InviteRow key={i.id} invite={i} />)}</ul>}
            {unsent.length > 0 && (
                <TagButton variant="outline" disabled={busy} onClick={() => void save(() => entriesApi.sendInvites())}>
                    Send {unsent.length} invite{unsent.length === 1 ? '' : 's'}
                </TagButton>
            )}
            <form ref={form} className="r27-stack" onSubmit={send}>
                {rows.map((r, i) => (
                    <div key={i} className="r27-fields">
                        <TextField label={`Member ${invites.length + i + 1} name`} value={r.name} onChange={v => setRow(i, 'name', v)} placeholder="Jane Doe" />
                        <TextField label={`Member ${invites.length + i + 1} phone or email`} value={r.contact} onChange={v => setRow(i, 'contact', v)} placeholder="0712 345 678 or jane@example.com" error={checked && isBadPhone(r.contact) ? CONTACT_HINT : undefined} />
                    </div>
                ))}
                <div className="r27-actions">
                    <TagButton variant="outline" onClick={() => setRows(prev => [...prev, blankMember()])}>+ Another member</TagButton>
                    <TagButton type="submit" variant="outline" disabled={busy || filled.length === 0}>Send invites</TagButton>
                </div>
            </form>
        </Card>
    );
}

const TeamRiders = () => {
    const { draft } = useDraft();
    const saved = useSavedRiders();
    useAddMyself(saved);
    const me = useOwnForm(saved);
    const riders = draft?.riders ?? [];
    return (
        <div className="r27-stack">
            <TeamName key={draft?.teamName ?? ''} />
            <SavedRiders riders={saved} title="Riders you can add yourself" />
            {riders.map(r => <RiderCard key={r.id} rider={r} />)}
            {riders.length === 0 && me ? <AddRider key="me" label="Add your details" initial={me} /> : <AddRider key="other" />}
            <Invites />
        </div>
    );
};

export default TeamRiders;
