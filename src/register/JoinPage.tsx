/**
 * /join/<token>: the team invite link a member opens. They log in (phone or email code), fill
 * in their own details once, and join the captain's entry. The captain pays for the team.
 * A used invite says "You're on the team" only to the member who used it (their account has the
 * team's entry); anyone else is told it has been accepted.
 */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import RegistrationStepLayout from '../components/registration/ui/RegistrationStepLayout';
import { useAuth } from '../context/AuthContext';
import { invitesApi, meApi, type InviteInfo, type RiderFields } from '../publicApi';
import { rideDayLabel } from '../utils/eventDates';
import { EMPTY_RIDER } from './fields';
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
                <p className="rg-text">This invite has already been accepted.</p>
                {account
                    ? <Link to="/account" className="rd4-cta-btn" style={{ alignSelf: 'flex-start' }}>My account</Link>
                    : <Link to={`/login?next=${encodeURIComponent(`/join/${token}`)}`} className="rd4-cta-btn" style={{ alignSelf: 'flex-start' }}>Log in</Link>}
            </Card>
        );
    } else if (joined || invite.status === 'joined') {
        body = (
            <Card label="Joined">
                <p className="rg-card-title">You're on {team}!</p>
                <p className="rg-text">{invite.captainFirstName ?? 'Your captain'} pays for the team. Once paid, your bib number shows in your account.</p>
                <Link to="/account" className="rd4-cta-btn" style={{ alignSelf: 'flex-start' }}>My account</Link>
            </Card>
        );
    } else if (invite.status === 'closed') {
        body = <Card label="Invite closed"><p className="rg-text">This invite has already been used or withdrawn. Ask your captain to send it again.</p></Card>;
    } else if (!account) {
        body = (
            <Card label="Log in">
                <p className="rg-text">Log in with your phone number or email to fill in your details. It takes a minute.</p>
                <Link to={`/login?next=${encodeURIComponent(`/join/${token}`)}`} className="rd4-cta-btn" style={{ alignSelf: 'flex-start' }}>Log in to join</Link>
            </Card>
        );
    } else {
        body = (
            <Card label="Your details">
                <p className="rg-card-title">Your details</p>
                <RiderFormPanel key={account.id} initial={initial} military={false} saveLabel="Join the team" busy={busy} error={error} onSave={accept} />
            </Card>
        );
    }

    return (
        <Layout maxWidth="max-w-5xl">
            <RegistrationStepLayout
                title={`Join ${team}`}
                subtitle={invite ? `${invite.captainFirstName ?? 'Your captain'} invited you to ride ${invite.circuitTitle ?? invite.circuitId} at ${invite.eventName}${day ? ` on ${day}` : ''}.` : undefined}
            >
                {authLoading ? null : body}
            </RegistrationStepLayout>
        </Layout>
    );
};

export default JoinPage;
