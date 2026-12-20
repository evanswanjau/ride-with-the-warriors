/**
 * /join/<token>: the team invite link a member opens. They log in (phone or email code), fill
 * in their own details once, and join the captain's entry. The captain pays for the team.
 * A used invite says "You're on the team" only to the member who used it (their account has the
 * team's entry); anyone else is told it has been accepted.
 */
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import { useAuth } from '../context/AuthContext';
import { TagLink } from '../kit';
import { invitesApi, meApi, type InviteInfo, type RiderFields } from '../publicApi';
import { rideDayLabel } from '../utils/eventDates';
import { EMPTY_RIDER } from './fields';
import { Top27 } from './Frame27';
import { RiderFormPanel } from './riders/RiderForm';
import { Card, ErrorNote } from './ui';

const JoinPage = () => {
    const { token = '' } = useParams();
    const { account, loading: authLoading } = useAuth();
    const [invite, setInvite] = useState<InviteInfo | null>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [joined, setJoined] = useState(false);
    /** For a used invite: whether the logged-in account is the member on the team (null: not known yet). */
    const [member, setMember] = useState<boolean | null>(null);

    useEffect(() => {
        let live = true;
        invitesApi.open(token)
            .then(r => { if (live) setInvite(r.invite); })
            .catch((e: unknown) => { if (live) setError(e instanceof Error ? e.message : 'This invite link could not be opened.'); });
        return () => { live = false; };
    }, [token]);

    useEffect(() => {
        if (invite?.status !== 'joined' || !account) return;
        let live = true;
        meApi.entries(invite.eventYear)
            .then(r => { if (live) setMember(r.registrations.some(e => e.role === 'participant' && e.circuitId === invite.circuitId && e.teamName === invite.teamName)); })
            .catch(() => { if (live) setMember(false); });
        return () => { live = false; };
    }, [invite, account]);

    const accept = async (fields: RiderFields) => {
        setBusy(true);
        setError('');
        try {
            await invitesApi.accept(token, fields);
            setJoined(true);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not join the team. Please try again.');
        } finally {
            setBusy(false);
        }
    };

    const team = invite?.teamName ?? 'the team';
    const day = rideDayLabel(invite?.rideDate ?? null, false);
    const initial = {
        ...EMPTY_RIDER,
        firstName: invite?.firstName ?? account?.firstName ?? '',
        lastName: invite?.lastName ?? account?.lastName ?? '',
        email: account?.email ?? '',
        phoneNumber: account?.phone ?? '',
    };

    let body;
    if (!invite) body = <ErrorNote message={error} />;
    else if (invite.status === 'joined' && !joined && account && member === null) body = null;
    else if (invite.status === 'joined' && !joined && !member) {
        body = (
            <Card label="Invite accepted">
                <p className="r27-text">This invite has already been accepted.</p>
                {account
                    ? <div><TagLink to="/account">My account</TagLink></div>
                    : <div><TagLink to={`/login?next=${encodeURIComponent(`/join/${token}`)}`}>Log in</TagLink></div>}
            </Card>
        );
    } else if (joined || invite.status === 'joined') {
        body = (
            <Card label="Joined">
                <p className="r27-title">You're on {team}!</p>
                <p className="r27-text">{invite.captainFirstName ?? 'Your captain'} pays for the team. Once paid, your bib number shows in your account.</p>
                <div><TagLink to="/account">My account</TagLink></div>
            </Card>
        );
    } else if (invite.status === 'closed') {
        body = <Card label="Invite closed"><p className="r27-text">This invite has already been used or withdrawn. Ask your captain to send it again.</p></Card>;
    } else if (!account) {
        body = (
            <Card label="Log in">
                <p className="r27-text">Log in with your phone number or email to fill in your details. It takes a minute.</p>
                <div><TagLink to={`/login?next=${encodeURIComponent(`/join/${token}`)}`}>Log in to join</TagLink></div>
            </Card>
        );
    } else {
        body = (
            <Card label="Your details">
                <p className="r27-title">Your details</p>
                <RiderFormPanel key={account.id} initial={initial} military={false} main saveLabel="Join the team" busy={busy} error={error} onSave={accept} />
            </Card>
        );
    }

    return (
        <Layout isFullWidth look27>
            <div className="k-root r27">
                <Top27
                    eyebrow="Team invite"
                    title={`Join ${team}`}
                    lead={invite ? `${invite.captainFirstName ?? 'Your captain'} invited you to ride ${invite.circuitTitle ?? invite.circuitId} at ${invite.eventName}${day ? ` on ${day}` : ''}.` : undefined}
                />
                <div className="r27-body"><div className="r27-in">{authLoading ? null : body}</div></div>
            </div>
        </Layout>
    );
};

export default JoinPage;
