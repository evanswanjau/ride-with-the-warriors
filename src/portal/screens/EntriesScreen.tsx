import { BibTag, TagLink } from '../../kit';
import { usePortalData } from '../PortalData';
import { EntryCard, YearSwitch, hasNextYear, mainEntry } from '../EntryCard';
import { Empty, LoadState, ScreenHeader } from '../ui';
import { fmtKes, isPaid, liveRiders } from '../format';

const EntriesScreen = () => {
    const { history, draft, year, setYear } = usePortalData();
    const entries = history?.registrations ?? [];
    const registeredNext = hasNextYear(history?.years);
    const main = mainEntry(entries, registeredNext, draft);
    const riders = entries.reduce((n, e) => n + liveRiders(e).length, 0);
    const paid = entries.filter(e => isPaid(e.status) && e.totalAmount != null).reduce((n, e) => n + (e.totalAmount ?? 0), 0);
    const bikes = entries.reduce((n, e) => n + liveRiders(e).filter(r => r.bikeHire && r.bikeHire.status !== 'CANCELLED').length, 0);

    return (
        <>
            <ScreenHeader title="Entries">
                {history && (
                    <p aria-live="polite">
                        RWTW {history.year} · {entries.length} {entries.length === 1 ? 'entry' : 'entries'} · {riders} {riders === 1 ? 'rider' : 'riders'}
                        {bikes > 0 && ` · ${bikes} ${bikes === 1 ? 'bike' : 'bikes'} hired`}
                        {paid > 0 && ` · ${fmtKes(paid)} paid`}
                    </p>
                )}
            </ScreenHeader>
            <div className="rp-page">
                {history && <YearSwitch years={history.years} year={year} onChange={setYear} />}
                <LoadState text="Loading your entries…" />
                {history && entries.length === 0 && (
                    <Empty>
                        <BibTag number={null} />
                        <p>No entries for {history.year}.</p>
                        <TagLink to="/register">Register for a ride</TagLink>
                    </Empty>
                )}
                <div className="rp-grid">
                    {entries.map(e => <EntryCard key={e.groupId} entry={e} main={e === main} registeredNext={registeredNext} draft={draft} />)}
                </div>
            </div>
        </>
    );
};

export default EntriesScreen;
