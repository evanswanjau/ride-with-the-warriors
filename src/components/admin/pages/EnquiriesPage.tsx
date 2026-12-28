import { useCallback, useState } from 'react';
import { LuCheck, LuDownload, LuReply, LuUndo2 } from 'react-icons/lu';
import type { AdminEnquiry } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { errorMessage } from '../api/http';
import { useExport } from '../hooks/useExport';
import { useLoad } from '../hooks/useLoad';
import { useUrlFilters } from '../hooks/useUrlFilters';
import { hasRole } from '../roles';
import Avatar from '../ui/Avatar';
import BackLink from '../ui/BackLink';
import { Button } from '../ui/Button';
import { EmptyState, ErrorBanner } from '../ui/Feedback';
import { dayTime } from '../ui/format';
import Notice from '../ui/Notice';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import Tabs from '../ui/Tabs';
import { useAdminShell } from '../useAdminShell';
import { moneyQuery, pageNumber } from './moneyFilters';
import MoneyTools from './MoneyTools';

const LIMIT = 20;

const replyLink = (e: AdminEnquiry) => `mailto:${e.email}?subject=${encodeURIComponent(`Re: ${e.subject || 'Your message to Ride With The Warriors'}`)}`;

/** Messages from the website's contact form: read, answer by email, tick off. */
export default function EnquiriesPage() {
    const { admin } = useAdminShell();
    const canChange = hasRole(admin, 'admin');
    const url = useUrlFilters();
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const closeNotice = useCallback(() => setNotice(null), []);
    const file = useExport();

    // The messages to answer come first; ?state=all is everything.
    const tab = ['done', 'all'].find(t => t === url.get('state')) ?? '';
    const page = pageNumber(url);
    const filters = { ...moneyQuery(url, undefined), state: tab === 'all' ? '' : tab || 'waiting' };
    const query = { ...filters, page, limit: LIMIT };
    const list = useLoad(() => adminApi.enquiries.list(query), JSON.stringify(query), 'Failed to load the messages');
    const rows = list.data?.enquiries ?? [];
    const total = list.data?.pagination.total ?? 0;
    const filtered = ['search', 'from', 'to'].some(url.get);

    const setDone = async (e: AdminEnquiry, done: boolean) => {
        setBusy(e.id);
        setError(null);
        try {
            await adminApi.enquiries.setDone(e.id, done);
            setNotice(done ? `Message of ${e.name} marked as answered.` : `Message of ${e.name} is back under To answer.`);
            list.reload();
        } catch (err) {
            setError(errorMessage(err, 'Could not save. Please try again.'));
        } finally {
            setBusy(null);
        }
    };

    return (
        <>
            {list.error && <ErrorBanner message={list.error} onAction={list.reload} />}
            {(error || file.error) && <ErrorBanner message={error ?? file.error ?? ''} actionLabel="Close" onAction={() => { setError(null); file.clearError(); }} />}
            <BackLink />
            <PageHeader title="Contact messages" actions={canChange && (
                <Button disabled={file.busy} title="Downloads the messages in the list below"
                    onClick={() => file.run(() => adminApi.exports.enquiries(filters), 'contact-messages.csv', () => setNotice('Messages exported.'))}><LuDownload aria-hidden /> Export</Button>
            )} />

            <div className="ov-panel">
                <Tabs label="Messages" value={tab} onPick={v => url.set({ state: v })} tabs={[
                    { value: '', label: 'To answer', count: list.data?.waiting, todo: true },
                    { value: 'done', label: 'Answered' },
                    { value: 'all', label: 'All' },
                ]} />
                <MoneyTools url={url} placeholder="Search name, email or words in the message" />
                {rows.length === 0 && (
                    <EmptyState>{list.error ? 'The messages could not be loaded.' : list.loading || !list.data ? 'Loading…' : filtered ? 'No messages match. Try other words.' : tab ? 'No messages here yet.' : 'Every message is answered.'}</EmptyState>
                )}
                <ul className={`fb-list${list.loading ? ' is-loading' : ''}`} aria-busy={list.loading}>
                    {rows.map(e => (
                        <li key={e.id}>
                            <div className="fb-who">
                                <Avatar name={e.name} />
                                <b>{e.name}</b>
                                <a className="mn-link" href={`mailto:${e.email}`}>{e.email}</a>
                                {e.phone && <a className="mn-link" href={`tel:${e.phone}`}>{e.phone}</a>}
                                <time dateTime={e.createdAt}>{dayTime(e.createdAt)}</time>
                            </div>
                            <div className="eq-text">
                                {e.subject && <h3>{e.subject}</h3>}
                                <p>{e.message}</p>
                                <div className="eq-acts">
                                    <a className="ui-btn ui-btn-plain" href={replyLink(e)}><LuReply aria-hidden /> Reply by email</a>
                                    {canChange && !e.doneAt && <Button disabled={busy !== null || list.loading} aria-label={`Mark the message of ${e.name} answered`} onClick={() => setDone(e, true)}><LuCheck aria-hidden /> Mark answered</Button>}
                                    {canChange && e.doneAt && <Button kind="quiet" disabled={busy !== null || list.loading} aria-label={`Message of ${e.name} is not answered`} onClick={() => setDone(e, false)}><LuUndo2 aria-hidden /> Not answered</Button>}
                                    {e.doneAt && <small>Answered {dayTime(e.doneAt)}{e.doneBy && ` by ${e.doneBy}`}</small>}
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
                {total > 0 && <Pagination page={page} pages={list.data?.pagination.pages ?? 1} total={total} limit={LIMIT} onPage={p => url.set({ page: p > 1 ? String(p) : '' })} />}
            </div>
            <Notice message={notice} onClose={closeNotice} />
        </>
    );
}
