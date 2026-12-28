import { Link } from 'react-router-dom';
import { LuChevronRight } from 'react-icons/lu';
import { TagLink } from '../../kit';
import { usePortalData } from '../PortalData';
import { YearSwitch } from '../EntryCard';
import { Empty, LoadState, ScreenHeader, StatusChip } from '../ui';
import { circuitName, fmtDob, fullName, initials, riderStatus } from '../format';
import type { Entry, Rider } from '../types';

export interface RiderWithEntry { rider: Rider; entry: Entry }

/** Every rider on this year's entries (all riders for entries you made, yourself for others). */
// eslint-disable-next-line react-refresh/only-export-components
export function ridersOf(entries: Entry[]): RiderWithEntry[] {
    return entries.flatMap(entry => entry.riders.map(rider => ({ rider, entry })));
}

const RidersScreen = () => {
    const { history, year, setYear } = usePortalData();
    const riders = history ? ridersOf(history.registrations) : [];

    return (
        <>
            <ScreenHeader title="My riders">
                <p>Everyone on your {history?.year ?? ''} entries. Keep their details right: they're checked against ID at check-in.</p>
            </ScreenHeader>
            <div className="rp-page">
                {history && <YearSwitch years={history.years} year={year} onChange={setYear} />}
                <LoadState />
                {history && riders.length === 0 && (
                    <Empty>
                        <p>No riders for {history.year} yet. Riders appear here when you register them.</p>
                        <TagLink to="/register">Register for a ride</TagLink>
                    </Empty>
                )}
                <ul className="rp-grid">
                    {riders.map(({ rider, entry }) => (
                        <li key={rider.id}>
                            <Link to={`/account/riders/${encodeURIComponent(rider.id)}?year=${entry.eventYear}`} className="rp-rider">
                                <span className="rp-av" aria-hidden>{initials(rider)}</span>
                                <span className="rp-row-main">
                                    <span className="rp-title">{fullName(rider)}</span>
                                    <span className="rp-sub">
                                        {circuitName(entry.circuitId)}{rider.category ? ` · ${rider.category}` : ''} · Born {fmtDob(rider.dob)}
                                    </span>
                                    {riderStatus(entry, rider) === 'CANCELLED' && <StatusChip status="CANCELLED" />}
                                </span>
                                <LuChevronRight size={22} aria-hidden />
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </>
    );
};

export default RidersScreen;
