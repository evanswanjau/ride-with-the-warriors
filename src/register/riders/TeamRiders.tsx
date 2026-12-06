/**
 * Team entry: the captain names the team, rides on it, and invites the other members by phone
 * or email. Each member opens their link (/join/<token>), logs in and fills in their own
 * details; the captain sees who has joined and pays once everyone is in.
 */
import { useEffect, useState, type FormEvent } from 'react';
import { useCurrentEvent } from '../../hooks/useCurrentEvent';
import { entriesApi, meApi, type InviteMember, type PastEntry, type TeamInvite } from '../../publicApi';
import { useDraft } from '../DraftContext';
import { fullName, headerChange } from '../fields';
import { Card, TextField } from '../ui';
import { AddRider, RiderCard } from './RiderCard';
import { SavedRiders } from './SavedRiders';

function TeamName() {
    const { draft, save, busy } = useDraft();
    const [name, setName] = useState(draft?.teamName ?? '');
    const saved = (draft?.teamName ?? '') === name.trim();
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (draft) void save(() => entriesApi.saveHeader(headerChange(draft, { teamName: name.trim() || null })));
    };
    return (
        <Card label="Team name">
            <form className="rg-stack" onSubmit={submit}>
                <TextField label="Team name" value={name} onChange={setName} placeholder="e.g. Rift Riders" required />
                <div className="rg-actions">
                    <button type="submit" className="rd4-cta-btn" disabled={busy || saved || !name.trim()}><span className="rd4-cta-shimmer" /><span>{saved && name ? 'Saved' : 'Save team name'}</span></button>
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
        <li className="rg-row" aria-label={name}>
            <div className="rg-row-main">
                <p className="rg-text rg-strong">{name}</p>
                <p className="rg-text">{invite.phone ?? invite.email}</p>
            </div>
            <div className="rg-actions">
                {invite.joined ? <span className="rg-chip">Joined</span> : <span className="rg-chip rg-chip--wait">{invite.sentAt ? 'Invite sent' : 'Not sent yet'}</span>}
                {!invite.joined && invite.sentAt && <button type="button" className="rg-link" disabled={busy} onClick={() => void save(() => entriesApi.sendInvites([invite.id]))}>Send again</button>}
                <button type="button" className="rg-link" disabled={busy} aria-label={`Withdraw ${name}`} onClick={() => void save(() => entriesApi.withdrawInvite(invite.id))}>Withdraw</button>
            </div>
        </li>
    );
}

const blankMember = () => ({ name: '', contact: '' });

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
    const invites = draft?.invites ?? [];
    const unsent = invites.filter(i => !i.sentAt && !i.joined);
    const filled = rows.filter(r => r.contact.trim());

    const send = async (e: FormEvent) => {
        e.preventDefault();
        if (filled.length && await save(() => entriesApi.invite(filled.map(toMember), true))) setRows([blankMember()]);
    };
    const setRow = (i: number, k: 'name' | 'contact', v: string) => setRows(prev => prev.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

    return (
        <Card label="Team members">
            <p className="rg-card-title">Team members</p>
            <p className="rg-text">Add each member's phone number or email. They get a link to fill in their own details.</p>
            {invites.length === 0 && teams.map(t => (
                <button key={t.groupId} type="button" className="rd4-back-btn" disabled={busy} onClick={() => void save(() => entriesApi.copyFrom(t.groupId))}>
                    Same team as last year{t.teamName ? `: ${t.teamName}` : ''}
                </button>
            ))}
            {invites.length > 0 && <ul aria-label="Invited members">{invites.map(i => <InviteRow key={i.id} invite={i} />)}</ul>}
            {unsent.length > 0 && (
                <button type="button" className="rd4-cta-btn" disabled={busy} onClick={() => void save(() => entriesApi.sendInvites())}>
                    <span className="rd4-cta-shimmer" /><span>Send {unsent.length} invite{unsent.length === 1 ? '' : 's'}</span>
                </button>
            )}
            <form className="rg-stack" onSubmit={send}>
                {rows.map((r, i) => (
                    <div key={i} className="rd4-grid">
                        <TextField label={`Member ${invites.length + i + 1} name`} value={r.name} onChange={v => setRow(i, 'name', v)} placeholder="Jane Doe" />
                        <TextField label={`Member ${invites.length + i + 1} phone or email`} value={r.contact} onChange={v => setRow(i, 'contact', v)} placeholder="0712 345 678 or jane@example.com" />
                    </div>
                ))}
                <div className="rg-actions">
                    <button type="button" className="rd4-back-btn" onClick={() => setRows(prev => [...prev, blankMember()])}>+ Another member</button>
                    <button type="submit" className="rd4-cta-btn" disabled={busy || filled.length === 0}><span className="rd4-cta-shimmer" /><span>Send invites</span></button>
                </div>
            </form>
        </Card>
    );
}

const TeamRiders = () => {
    const { draft } = useDraft();
    const riders = draft?.riders ?? [];
    return (
        <div className="rg-stack">
            <TeamName />
            <SavedRiders title="Riders you can add yourself" />
            {riders.map(r => <RiderCard key={r.id} rider={r} />)}
            <AddRider />
            <Invites />
        </div>
    );
};

export default TeamRiders;
