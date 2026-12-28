import { useCallback, useState } from 'react';
import { LuDownload, LuStar } from 'react-icons/lu';
import { useLocation } from 'react-router-dom';
import type { AdminFeedbackEntry } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useExport } from '../hooks/useExport';
import { useLoad } from '../hooks/useLoad';
import { useUrlFilters } from '../hooks/useUrlFilters';
import { inYear, searchLink } from '../links';
import { hasRole } from '../roles';
import Avatar from '../ui/Avatar';
import BackLink from '../ui/BackLink';
import { Button } from '../ui/Button';
import { EmptyState, ErrorBanner } from '../ui/Feedback';
import { dayTime, statusLabel } from '../ui/format';
import Notice from '../ui/Notice';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import { useAdminShell } from '../useAdminShell';
import { moneyQuery, pageNumber } from './moneyFilters';
import MoneyTools from './MoneyTools';
import Link from '../ui/Link';

const LIMIT = 20;
const ROLES: Record<string, string> = { CYCLIST: 'Rider', ATTENDEE: 'Attendee', SPONSOR: 'Sponsor', ORGANISER: 'Organiser' };
const RATINGS = ['5', '4', '3', '2', '1'];
const stars = (n: string) => `${n} ${n === '1' ? 'star' : 'stars'}`;

const nameOf = (e: AdminFeedbackEntry) => [e.firstName, e.lastName].filter(Boolean).join(' ').trim();

export default function FeedbackPage() {
    const { admin, year } = useAdminShell();
    const url = useUrlFilters();
    const here = useLocation();
    const state = { back: { to: `/admin/feedback${here.search}`, label: 'feedback', state: here.state } };
    const [notice, setNotice] = useState<string | null>(null);
    const closeNotice = useCallback(() => setNotice(null), []);
    const file = useExport();

    const page = pageNumber(url);
    const filters = { ...moneyQuery(url, year), role: url.get('role'), rating: url.get('rating') };
    const query = { ...filters, page, limit: LIMIT };
    const list = useLoad(() => adminApi.feedback(query), JSON.stringify(query), 'Failed to load the feedback');

    const data = list.data;
    const entries = data?.entries ?? [];
    const found = data?.pagination.total ?? 0;
    const filtered = ['search', 'role', 'rating', 'from', 'to'].some(url.get);
    const countOf = (rating: string) => data?.ratings.find(r => r.value === rating)?.count ?? 0;

    return (
        <>
            {list.error && <ErrorBanner message={list.error} onAction={list.reload} />}
            {file.error && <ErrorBanner message={file.error} actionLabel="Close" onAction={file.clearError} />}
            <BackLink />
            <PageHeader title="Feedback" actions={hasRole(admin, 'admin') && (
                <Button disabled={file.busy} title="Downloads the answers in the list below"
                    onClick={() => file.run(() => adminApi.exports.feedback(filters), `feedback-${year ?? 'all'}.csv`, () => setNotice('Feedback exported.'))}><LuDownload aria-hidden /> Export</Button>
            )} />

            <div className="ov-panel">
                <div className="fb-top">
                    <p className="fb-average">
                        <b>{data ? (data.total ? data.averageRating.toFixed(1) : '–') : '…'}</b>
                        <span>out of 5, from {(data?.total ?? 0).toLocaleString()} {data?.total === 1 ? 'answer' : 'answers'}{year ? ` about the ${year} ride` : ''}</span>
                    </p>
                    <div className="fb-bars" role="group" aria-label="Show one rating">
                        {RATINGS.map(r => {
                            const only = url.get('rating') === r;
                            return (
                                <button key={r} type="button" aria-pressed={url.list('rating').includes(r)} aria-label={`${stars(r)}: ${countOf(r)}`} onClick={() => url.set({ rating: only ? '' : r })}>
                                    <span>{r} <LuStar aria-hidden /></span>
                                    <i aria-hidden><i style={{ width: `${data?.total ? (countOf(r) / data.total) * 100 : 0}%` }} /></i>
                                    <span>{data ? countOf(r).toLocaleString() : ''}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
                <MoneyTools url={url} placeholder="Search name or words in the answers" ticks={[
                    { key: 'role', label: 'Role', names: ROLES, counts: data?.roles },
                    { key: 'rating', label: 'Rating', names: Object.fromEntries(RATINGS.map(r => [r, stars(r)])), counts: data?.ratings },
                ]} />
                {filtered && data && <div className="rg-sum"><p aria-live="polite"><span><b>{found.toLocaleString()}</b> {found === 1 ? 'answer matches' : 'answers match'}</span></p></div>}

                {entries.length === 0 && (
                    <EmptyState>
                        {list.error ? 'The feedback could not be loaded.' : list.loading || !data ? 'Loading…' : filtered ? 'No answers match. Try fewer filters or other words.'
                            : <>No feedback{year ? ` about the ${year} ride` : ''} yet. The form is opened and closed on <Link className="ad-link" to={inYear('/admin/events', year)} state={state}>Events</Link>.</>}
                    </EmptyState>
                )}
                <ul className={`fb-list${list.loading ? ' is-loading' : ''}`} aria-busy={list.loading}>
                    {entries.map(e => {
                        const name = nameOf(e);
                        const next = e.eventYear ? `for ${e.eventYear + 1}` : 'next time';
                        return (
                            <li key={e.id}>
                                <div className="fb-who">
                                    <Avatar name={name} />
                                    {name && e.role === 'CYCLIST' ? <Link to={searchLink('registrations', name, e.eventYear ?? year)} state={state} title="Look for this rider in Registrations">{name}</Link> : <b>{name || 'No name given'}</b>}
                                    <span>{ROLES[e.role] ?? statusLabel(e.role)}</span>
                                    <span className="fb-stars" role="img" aria-label={`${e.rating} out of 5`}>{[1, 2, 3, 4, 5].map(n => <LuStar key={n} aria-hidden className={n <= e.rating ? 'is-on' : undefined} />)}</span>
                                    <time dateTime={e.createdAt}>{dayTime(e.createdAt)}</time>
                                </div>
                                {(e.highlights || e.improvements) ? (
                                    <div className="fb-answers">
                                        {e.highlights && <div><h3>What went well</h3><p>{e.highlights}</p></div>}
                                        {e.improvements && <div><h3>What to improve {next}</h3><p>{e.improvements}</p></div>}
                                    </div>
                                ) : <p className="fb-none">Gave a rating only.</p>}
                            </li>
                        );
                    })}
                </ul>
                {found > 0 && <Pagination page={page} pages={data?.pagination.pages ?? 1} total={found} limit={LIMIT} onPage={p => url.set({ page: p > 1 ? String(p) : '' })} />}
            </div>
            <Notice message={notice} onClose={closeNotice} />
        </>
    );
}
