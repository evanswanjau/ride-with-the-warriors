import { Link, useLocation, useParams } from 'react-router-dom';
import { LuArrowLeft } from 'react-icons/lu';
import { adminApi } from '../api/adminApi';
import { useLoad } from '../hooks/useLoad';
import { hasRole } from '../roles';
import { ErrorBanner } from '../ui/Feedback';
import { StatusPill } from '../ui/StatusPill';
import { cap, dayTime } from '../ui/format';
import Avatar from '../ui/Avatar';
import { useAdminShell } from '../useAdminShell';
import { amountOf, registrationGroups } from './registrationFields';
import RegistrationActions from './RegistrationActions';

/** One rider on a page of their own: what an admin can do, then who they are and what was changed. */
export default function RiderPage() {
    const { id = '' } = useParams();
    const { admin, year } = useAdminShell();
    // The list passes its filters along, so going back lands on the same list.
    const from = (useLocation().state as { from?: string } | null)?.from ?? (year ? `?year=${year}` : '');
    const { data, error, reload } = useLoad(() => adminApi.registrations.list({ search: id, limit: 1 }), id, 'Failed to load the rider');
    const reg = data?.registrations.find(r => r.id === id);

    const facts = reg && (
        <div className="rd-facts">
            {registrationGroups(reg).map(({ title, fields }) => (
                <section key={title} className="ov-panel">
                    <h2>{title}</h2>
                    <dl>{fields.map(f => <div key={f.label}><dt>{f.label}</dt><dd>{f.val}</dd></div>)}</dl>
                </section>
            ))}
        </div>
    );

    return (
        <>
            {error && <ErrorBanner message={error} onAction={reload} />}
            <div className="rd-head">
                <Link className="ad-link" to={`/admin/registrations${from}`}><LuArrowLeft aria-hidden /> Back to registrations</Link>
                {reg && (
                    <div className="rd-name">
                        <Avatar name={`${reg.firstName} ${reg.lastName}`} />
                        <div>
                            <h1 className="ad-page-title">{cap(reg.firstName)} {cap(reg.lastName)}</h1>
                            <p><StatusPill status={reg.status} /> <span>{amountOf(reg)}</span> <span>Registered {dayTime(reg.createdAt)}</span></p>
                        </div>
                    </div>
                )}
            </div>
            {!data && !error && <p className="ov-none">Loading…</p>}
            {data && !reg && <p className="ov-none">This rider was not found.</p>}
            {reg && (hasRole(admin, 'admin') ? <RegistrationActions key={reg.id} reg={reg} onChanged={reload}>{facts}</RegistrationActions> : facts)}
        </>
    );
}
