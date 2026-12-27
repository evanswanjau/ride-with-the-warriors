import { useRef, useState } from 'react';
import { LuRefreshCw } from 'react-icons/lu';
import { useLocation } from 'react-router-dom';
import type { BulkMessage, MessagePreview, ReachNumbers, SendResult } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { AdminApiError, errorMessage } from '../api/http';
import { useDebounced } from '../hooks/useDebounced';
import { useLoad } from '../hooks/useLoad';
import { useUrlFilters } from '../hooks/useUrlFilters';
import { hasRole } from '../roles';
import BackLink from '../ui/BackLink';
import { Button, IconButton } from '../ui/Button';
import ConfirmWindow from '../ui/ConfirmWindow';
import PageHeader from '../ui/PageHeader';
import { useAdminShell } from '../useAdminShell';
import { audienceOf, audienceWords, groupOf, type PeopleFile } from './messages/audience';
import CheckAndSend from './messages/CheckAndSend';
import Compose from './messages/Compose';
import { BY, namesIn, people } from './messages/messageText';
import Recipients from './messages/Recipients';
import TopUpWindow from './messages/TopUpWindow';
import { useDraft } from './messages/useDraft';

/** SMS and email to many people. Opening the page, with or without a group in its address, never sends anything. */
export default function MessagesPage() {
    const { admin } = useAdminShell();
    const [toppingUp, setToppingUp] = useState(false);
    const balance = useLoad(() => adminApi.messages.smsBalance(), '', 'The SMS credits could not be read');

    return (
        <>
            <BackLink />
            <PageHeader title="Communications" actions={(
                <div className="rg-head-acts cm-credit">
                    <span aria-live="polite">SMS credits: <b>{balance.loading ? '…' : balance.error ? 'not known' : balance.data?.credit ?? 'not known'}</b></span>
                    <IconButton label="Check the SMS credits again" tip="Check again" onClick={balance.reload}><LuRefreshCw aria-hidden /></IconButton>
                    <Button onClick={() => setToppingUp(true)}>Top up</Button>
                </div>
            )} />
            {hasRole(admin, 'super_admin') ? <Composer onSent={balance.reload} /> : <div className="ov-panel"><p className="ov-none">Only a super admin can send messages. Ask one of them to write to your riders.</p></div>}
            {toppingUp && <TopUpWindow onRefresh={balance.reload} onClose={() => setToppingUp(false)} />}
        </>
    );
}

function Composer({ onSent }: { onSent: () => void }) {
    const { year } = useAdminShell();
    const url = useUrlFilters();
    const here = useLocation();
    const state = { back: { to: `/admin/communications${here.search}`, label: 'your message', state: here.state } };
    const { draft, change } = useDraft();
    const [file, setFile] = useState<PeopleFile | null>(null);
    const [tried, setTried] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    /** With the message it was made for: after any change it no longer counts. */
    const [made, setMade] = useState<{ message: BulkMessage; key: string; preview: MessagePreview } | null>(null);
    const [asking, setAsking] = useState(false);
    const [sent, setSent] = useState<SendResult | null>(null);
    /** A send that broke off. The same message previewed again carries on with it, so nobody gets it twice. */
    const broken = useRef<{ key: string; sendId: string } | null>(null);

    const group = groupOf(url);
    const message: BulkMessage = { ...audienceOf(url, draft, file, year), subject: draft.mode === 'sms' ? '' : draft.subject.trim(), message: draft.message.trim() };
    const key = JSON.stringify(message);
    const preview = made?.key === key ? made.preview : null;

    // Counted again when the people change, or when the text starts to use names; not at every letter.
    const counted: BulkMessage = { ...message, subject: namesIn(message.subject), message: namesIn(message.message) };
    const countKey = JSON.stringify(counted);
    const settledKey = useDebounced(countKey, 400);
    const nobody = group === 'typed' ? !(draft.mode !== 'email' && draft.phones.trim()) && !(draft.mode !== 'sms' && draft.emails.trim()) : group === 'file' && !file?.people.length;
    const reach = useLoad<ReachNumbers | null>(() => (nobody ? Promise.resolve(null) : adminApi.messages.reach(counted)), settledKey, 'The people could not be counted');

    const mistakes = {
        who: !nobody ? null : group === 'file' ? 'Choose a file with at least one person.' : draft.mode === 'email' ? 'Type at least one email.' : draft.mode === 'sms' ? 'Type at least one phone number.' : 'Type at least one phone number or email.',
        subject: draft.mode !== 'sms' && !message.subject ? 'Write a subject.' : null,
        message: message.message ? null : 'Write a message.',
    };
    const wrong = Object.values(mistakes).some(Boolean);

    const makePreview = async () => {
        setTried(true);
        setSent(null);
        setError(null);
        if (wrong) return;
        setBusy(true);
        try {
            const answer = await adminApi.messages.preview(message);
            setMade({ message, key, preview: broken.current?.key === key ? { ...answer, sendId: broken.current.sendId } : answer });
        } catch (e) {
            setError(errorMessage(e, 'The preview did not work. Please try again.'));
        } finally {
            setBusy(false);
        }
    };

    const send = async () => {
        if (!made) return;
        try {
            const result = await adminApi.messages.send(made.message, made.preview);
            setSent(result);
            // When some failed, everything stays as it is: sending the same message again reaches only those.
            if (result.smsStats.failed + result.emailStats.failed > 0) {
                broken.current = { key: made.key, sendId: made.preview.sendId };
                return;
            }
            broken.current = null;
            setMade(null);
            setTried(false);
            change({ subject: '', message: '' });
        } catch (e) {
            if (e instanceof AdminApiError && e.status === 409) {
                // Other people than in the preview: back to the page, to look again.
                setAsking(false);
                setMade(null);
                setError(e.message);
            } else {
                broken.current = { key: made.key, sendId: made.preview.sendId };
            }
            throw e;
        }
    };

    return (
        <div className="cm">
            <Recipients url={url} search={here.search} state={state} year={year} draft={draft} change={change} file={file} onFile={setFile} mistake={tried ? mistakes.who : null}
                reach={reach.error || nobody ? null : reach.data} counting={reach.loading || settledKey !== countKey} reachError={reach.error} onRetry={reach.reload} />
            <Compose group={group} draft={draft} change={change} mistakes={tried ? mistakes : { subject: null, message: null }} />
            <CheckAndSend group={group} year={year} state={state} preview={preview} stale={!!made && !preview} busy={busy} error={error} onPreview={makePreview} onSend={() => setAsking(true)} sent={sent} />
            {asking && made && (
                <ConfirmWindow
                    danger
                    title={`Send to ${people(made.preview.recipientsCount)} by ${BY[made.message.mode]}?`}
                    body="These are real people. The messages go out at once and cannot be taken back."
                    facts={[
                        ['To', audienceWords(url)],
                        ...(made.preview.smsCount ? [['SMS', made.preview.smsCount.toLocaleString()] as const] : []),
                        ...(made.preview.emailCount ? [['Emails', made.preview.emailCount.toLocaleString()] as const, ['Subject', made.message.subject] as const] : []),
                    ]}
                    confirmLabel={`Send to ${people(made.preview.recipientsCount)}`}
                    keepLabel="Not yet"
                    onConfirm={send}
                    onDone={() => { setAsking(false); onSent(); }}
                    onClose={() => setAsking(false)}
                />
            )}
        </div>
    );
}
