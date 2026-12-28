import { useCallback, useState } from 'react';
import { LuPrinter } from 'react-icons/lu';
import { useLocation } from 'react-router-dom';
import type { BibJobProgress } from '../../../adminTypes';
import AdminBibVisual from '../AdminBibVisual';
import { adminApi } from '../api/adminApi';
import { saveFile } from '../api/download';
import { errorMessage } from '../api/http';
import { useLoad } from '../hooks/useLoad';
import { usePricingCategories } from '../hooks/usePricingCategories';
import { useUrlFilters } from '../hooks/useUrlFilters';
import { inYear } from '../links';
import { hasRole } from '../roles';
import BackLink from '../ui/BackLink';
import { Button } from '../ui/Button';
import { EmptyState, ErrorBanner } from '../ui/Feedback';
import Notice from '../ui/Notice';
import PageHeader from '../ui/PageHeader';
import Pagination from '../ui/Pagination';
import Tabs from '../ui/Tabs';
import { useAdminShell } from '../useAdminShell';
import { bibsFileName, generateBibsPdf } from './generateBibs';
import { pageNumber } from './moneyFilters';
import { HAS_PLACE, listQuery } from './registrationFilters';
import RegistrationTools from './RegistrationTools';
import Link from '../ui/Link';

const LIMIT = 24;
/** A rider keeps their bib number when the entry is cancelled or set back to not paid, so those are kept apart. */
const TABS = [
    { value: '', label: 'To print', statuses: HAS_PLACE },
    { value: 'UNPAID', label: 'Not paid', statuses: ['UNPAID'] },
    { value: 'CANCELLED', label: 'Cancelled', statuses: ['CANCELLED'] },
];
const SORTS = [['bib', 'Bib number'], ['category', 'Category'], ['name', 'Name']] as const;

const bibsCount = (n: number) => `${n.toLocaleString()} ${n === 1 ? 'bib' : 'bibs'}`;

/** The bibs as they will be printed. The PDF takes the same filters and order as the page. */
export default function BibsPage() {
    const { admin, year } = useAdminShell();
    const url = useUrlFilters();
    const here = useLocation();
    const state = { back: { to: `/admin/bibs${here.search}`, label: 'bibs', state: here.state } };
    const { categories } = usePricingCategories(year);
    const [progress, setProgress] = useState<BibJobProgress | null>(null);
    const [printError, setPrintError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const closeNotice = useCallback(() => setNotice(null), []);

    const tab = TABS.find(t => t.value === url.get('status')) ?? TABS[0];
    const sort = SORTS.find(([v]) => v === url.get('sort'))?.[0] ?? 'bib';
    const page = pageNumber(url);
    const filters = { ...listQuery(url, year), late: '', status: tab.statuses.join(','), bib: 'true' };
    const query = { ...filters, sort, page, limit: LIMIT };
    const list = useLoad(() => adminApi.registrations.list(query), JSON.stringify(query), 'Failed to load the bibs');
    const options = useLoad(() => adminApi.registrations.options(filters), JSON.stringify(filters), 'Failed to count the filters');

    const riders = list.data?.registrations ?? [];
    const counts = list.data?.counts;
    const total = list.data?.totals?.riders ?? 0;
    const countOf = (statuses: string[]) => counts && statuses.reduce((n, s) => n + (counts[s] ?? 0), 0);

    const canChange = hasRole(admin, 'admin');
    const missingQuery = { year, bib: 'missing', page: 1, limit: 1 };
    const missing = useLoad(() => adminApi.registrations.list(missingQuery), JSON.stringify(missingQuery), 'Failed to count the riders without a bib');
    const without = missing.data?.totals?.riders ?? 0;
    const [giving, setGiving] = useState(false);
    const giveBibs = async () => {
        if (!year) return;
        setGiving(true);
        setPrintError(null);
        try {
            const { assigned, stillMissing } = await adminApi.bibs.assignMissing(year);
            setNotice(`${bibsCount(assigned)} given.${stillMissing ? ` ${stillMissing.toLocaleString()} could not be given: check their circuit and category.` : ''}`);
            list.reload();
            missing.reload();
        } catch (e) {
            setPrintError(errorMessage(e, 'The bibs could not be given.'));
        } finally {
            setGiving(false);
        }
    };

    const print = async () => {
        setPrintError(null);
        setProgress({ pct: 0, processed: 0, total });
        try {
            saveFile(await generateBibsPdf({ ...filters, sort }, setProgress), bibsFileName(tab.value || 'PAID', url.get('category')));
            setNotice(`${bibsCount(total)} saved as a PDF.`);
        } catch (e) {
            setPrintError(errorMessage(e, e instanceof Error ? e.message : 'The bibs could not be printed.'));
        } finally {
            setProgress(null);
        }
    };

    return (
        <>
            {list.error && <ErrorBanner message={list.error} onAction={list.reload} />}
            {printError && <ErrorBanner message={printError} actionLabel="Close" onAction={() => setPrintError(null)} />}
            <BackLink />
            <PageHeader title="Bibs" actions={canChange && (
                // Until the list has followed the filters, its number is not yet the one that would be printed.
                <Button kind="main" disabled={!!progress || list.loading || !!list.error || total === 0} title="A PDF of every bib in the list below, two to a page" onClick={print}>
                    <LuPrinter aria-hidden /> {progress ? `Preparing ${progress.pct}%` : total ? `Print ${bibsCount(total)}` : 'Print bibs'}
                </Button>
            )} />

            {without > 0 && (
                <div className="cm-warn bb-missing">
                    <span><b>{without.toLocaleString()} paid {without === 1 ? 'rider has' : 'riders have'} no bib.</b> <Link className="ad-link" to={inYear('/admin/registrations?bib=missing', year)} state={state}>See who</Link></span>
                    {canChange && !!year && <Button disabled={giving} onClick={giveBibs}>{giving ? 'Giving…' : 'Give them bibs'}</Button>}
                </div>
            )}
            <div className="ov-panel">
                <Tabs label="Status" value={tab.value} onPick={v => url.set({ status: v })}
                    tabs={TABS.filter(t => !t.value || t === tab || countOf(t.statuses)).map(t => ({ value: t.value, label: t.label, count: countOf(t.statuses) }))} />
                <RegistrationTools url={url} counts={options.data?.options ?? null} placeholder="Search bib, name, phone or team" />
                <div className="rg-sum">
                    <p aria-live="polite">{list.data && <span><b>{total.toLocaleString()}</b> {total === 1 ? 'bib' : 'bibs'}</span>}</p>
                    <select className="ui-in rg-sort is-always" aria-label="Sort by" value={sort} onChange={e => url.set({ sort: e.target.value === 'bib' ? '' : e.target.value })}>
                        {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                </div>
                <div className={`rg-list${list.loading ? ' is-loading' : ''}`} aria-busy={list.loading}>
                    {riders.length > 0
                        ? <AdminBibVisual riders={riders} categories={categories} year={year} state={state} />
                        : <EmptyState>{list.error ? 'The bibs could not be loaded.' : list.loading || !list.data ? 'Loading…' : 'No bibs match. A rider gets a bib once they have paid.'}</EmptyState>}
                </div>
                <Pagination page={page} pages={list.data?.pagination?.pages ?? 1} total={list.data?.pagination?.total ?? 0} limit={LIMIT} onPage={p => url.set({ page: p > 1 ? String(p) : '' })} />
            </div>
            <Notice message={notice} onClose={closeNotice} />
        </>
    );
}
