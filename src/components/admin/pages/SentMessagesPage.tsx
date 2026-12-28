import { useCallback, useState } from 'react';
import { LuRefreshCw, LuRotateCw } from 'react-icons/lu';
import type { SentMessage } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { errorMessage } from '../api/http';
import { useLoad } from '../hooks/useLoad';
import { useUrlFilters } from '../hooks/useUrlFilters';
import { hasRole } from '../roles';
import BackLink from '../ui/BackLink';
import { Button } from '../ui/Button';
import ConfirmWindow from '../ui/ConfirmWindow';
import { ErrorBanner, TableMessage } from '../ui/Feedback';
import { dayTime } from '../ui/format';
import Notice from '../ui/Notice';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import SearchBox from '../ui/SearchBox';
import { StatusPill } from '../ui/StatusPill';
import Tabs from '../ui/Tabs';
import { useAdminShell } from '../useAdminShell';
import { pageNumber } from './moneyFilters';
import { canRetry, SENT_LOOK, SENT_WORDS, templateWords } from './sentWords';

const LIMIT = 50;
const COLUMNS = 5;

/** Every SMS and email the site sent by itself or from Communications, with those that did not arrive to try again. */
export default function SentMessagesPage() {
    const { admin } = useAdminShell();
    const canChange = hasRole(admin, 'admin');
    const url = useUrlFilters();
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [asking, setAsking] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);
    const closeNotice = useCallback(() => setNotice(null), []);

    const status = url.get('status').toUpperCase();
    const page = pageNumber(url);
    const query = { status, recipient: url.get('search').trim(), page, limit: LIMIT };
    const list = useLoad(() => adminApi.sent.list(query), JSON.stringify(query), 'Failed to load the messages');
    const summary = useLoad(() => adminApi.sent.summary(), '', 'Failed to count the messages');
    const counts = summary.data?.counts;
    const rows = list.data?.notifications ?? [];
    const total = list.data?.total ?? 0;
    const reload = () => { list.reload(); summary.reload(); };

    const retry = async (m: SentMessage) => {
        setBusy(m.id);
        setError(null);
        try {
            await adminApi.sent.retry(m.id);
            setNotice(`Trying ${m.recipient} again.`);
            reload();
        } catch (e) {
            setError(errorMessage(e, 'It could not be tried again.'));
        } finally {
            setBusy(null);
        }
    };

    return (
        <>
            {list.error && <ErrorBanner message={list.error} onAction={list.reload} />}
            {error && <ErrorBanner message={error} actionLabel="Close" onAction={() => setError(null)} />}
            <BackLink />
            <PageHeader title="Sent messages" actions={(
                <div className="rg-head-acts">
                    <Button disabled={list.loading} onClick={reload}><LuRefreshCw aria-hidden /> Refresh</Button>
                    {canChange && !!counts?.FAILED && <Button kind="main" onClick={() => setAsking(true)}><LuRotateCw aria-hidden /> Try all again</Button>}
                </div>
            )} />

            <div className="ov-panel">
                <Tabs label="Status" value={status} onPick={v => url.set({ status: v })} tabs={[
                    { value: '', label: 'All', count: counts && Object.values(counts).reduce((n, c) => n + c, 0) },
                    { value: 'SENT', label: SENT_WORDS.SENT, count: counts && (counts.SENT ?? 0) },
                    { value: 'PENDING', label: SENT_WORDS.PENDING, count: counts && (counts.PENDING ?? 0) },
                    { value: 'FAILED', label: SENT_WORDS.FAILED, count: counts && (counts.FAILED ?? 0), todo: true },
                ]} />
                <div className="ui-tools rg-tools">
                    <SearchBox value={url.get('search')} onSearch={search => url.set({ search })} placeholder="Search a phone number or email" />
                    {url.get('search') && <button type="button" className="ui-clear" onClick={() => url.set({ search: '' })}>Clear all</button>}
                </div>
                <div className={`rg-list${list.loading ? ' is-loading' : ''}`} aria-busy={list.loading}>
                    <table className="ad-table mn-table">
                        <thead>
                            <tr>
                                <th className="ad-th">To</th>
                                <th className="ad-th">Message</th>
                                <th className="ad-th">Status</th>
                                <th className="ad-th">When</th>
                                <th className="ad-th" aria-label="Actions" />
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 && (
                                <TableMessage colSpan={COLUMNS}>
                                    {list.error ? 'The list could not be loaded.' : list.loading || !list.data ? 'Loading…' : status === 'FAILED' && !url.get('search') ? 'Every message arrived.' : 'No messages match.'}
                                </TableMessage>
                            )}
                            {rows.map(m => (
                                <tr key={m.id} className="ad-tr">
                                    <td className="ad-td mn-who"><span title={m.recipient}>{m.recipient}</span></td>
                                    <td className="ad-td mn-for">{templateWords(m.template)}<small className="mn-sub">{m.channel === 'SMS' ? 'SMS' : 'Email'}</small></td>
                                    <td className="ad-td mn-status">
                                        <StatusPill status={SENT_LOOK[m.status] ?? m.status} word={SENT_WORDS[m.status]} />
                                        {m.status === 'FAILED' && m.lastError && <small className="mn-sub" title={m.lastError}>{m.lastError}</small>}
                                    </td>
                                    <td className="ad-td mn-date">{dayTime(m.sentAt ?? m.createdAt)}</td>
                                    <td className="ad-td mn-acts">
                                        {canChange && canRetry(m) && <Button disabled={busy !== null || list.loading} aria-label={`Try ${m.recipient} again`} onClick={() => retry(m)}><LuRotateCw aria-hidden /> {busy === m.id ? 'Trying…' : 'Try again'}</Button>}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <Pagination page={page} pages={Math.max(1, Math.ceil(total / LIMIT))} total={total} limit={LIMIT} onPage={p => url.set({ page: p > 1 ? String(p) : '' })} />
            </div>

            {asking && (
                <ConfirmWindow
                    title="Try all of them again?"
                    body="Messages of the last week that did not arrive are sent once more, to real people. Login codes are left out: they are too old to use."
                    confirmLabel="Try all again"
                    keepLabel="Not now"
                    onConfirm={async () => { const { requeued } = await adminApi.sent.retryFailed(); setNotice(requeued ? `Trying ${requeued.toLocaleString()} ${requeued === 1 ? 'message' : 'messages'} again.` : 'Nothing from the last week to try again.'); }}
                    onDone={() => { setAsking(false); reload(); }}
                    onClose={() => setAsking(false)}
                />
            )}
            <Notice message={notice} onClose={closeNotice} />
        </>
    );
}
