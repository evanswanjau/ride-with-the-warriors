import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LuPlus, LuTicket, LuHeart, LuTrophy } from 'react-icons/lu';
import { useAuth } from '../../context/AuthContext';
import { usePortalData } from '../PortalData';
import { highlightImgProps, PAGES27 } from '../../data/highlights';
import FlipNumber from '../../components/common/FlipNumber';
import { BibTag, TagLink } from '../../kit';
import { RankStripes } from '../../pages/page27/parts';
import '../../pages/home27/hero.css';
import { EntryCard, mainEntry } from '../EntryCard';
import { InstallCard } from '../InstallCard';
import { Callout, Empty, LoadState } from '../ui';
import { NEXT_EVENT, countdown } from '../event';
import { entryStatus } from '../format';
import { beingChecked } from '../reports';

function Countdown() {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        if (!NEXT_EVENT.date) return;
        const t = setInterval(() => setNow(Date.now()), 30_000);
        return () => clearInterval(t);
    }, []);

    const when = NEXT_EVENT.date
        ? new Date(NEXT_EVENT.date).toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })
        : 'Date to be announced';
    const c = NEXT_EVENT.date ? countdown(NEXT_EVENT.date, now) : null;

    return (
        <section className="rp-next" aria-label="Next event">
            <p className="rp-next-when"><b>{when}</b>{NEXT_EVENT.venue && <span>{NEXT_EVENT.venue}</span>}</p>
            {c && !c.done && (
                <div className="rp-count" role="timer" aria-label={`${c.days} days, ${c.hours} hours and ${c.minutes} minutes to go`}>
                    <div className="rp-count-cell"><b className="rp-count-num"><FlipNumber value={c.days} /></b><span className="rp-count-unit">days</span></div>
                    <div className="rp-count-cell"><b className="rp-count-num"><FlipNumber value={c.hours} /></b><span className="rp-count-unit">hrs</span></div>
                    <div className="rp-count-cell"><b className="rp-count-num"><FlipNumber value={c.minutes} /></b><span className="rp-count-unit">min</span></div>
                </div>
            )}
        </section>
    );
}

const HomeScreen = () => {
    const { account } = useAuth();
    const { history, draft, registeredNext } = usePortalData();
    const entries = history?.registrations.filter(e => entryStatus(e) !== 'CANCELLED') ?? [];
    const unpaid = entries.filter(e => e.status === 'UNPAID' && e.role === 'owner' && !beingChecked(e.paymentReport)).length;
    const main = mainEntry(entries, registeredNext, draft);

    return (
        <>
            <header className="k-dark rp-home">
                <img {...highlightImgProps(PAGES27.smiles, '(min-width: 900px) 60vw, 100vw')} alt="" className="rp-home-photo" />
                <div className="rp-home-text">
                    <div className="h27-eye"><RankStripes /><p>Your account</p></div>
                    <h1>{`Hi, ${account?.firstName ?? ''}`}</h1>
                    <Countdown />
                </div>
            </header>
            <div className="rp-page">
                {unpaid > 0 && (
                    <Callout kind="warn">
                        <strong>{unpaid === 1 ? '1 entry is' : `${unpaid} entries are`} waiting for payment.</strong> Bibs are assigned once it's paid.
                    </Callout>
                )}

                <div className="rp-split">
                    <section className="rp-stack" aria-labelledby="rp-my-entries">
                        <div className="rp-section-head">
                            <h2 id="rp-my-entries" className="rp-h2">My entries{history && entries.length > 0 ? ` · ${history.year}` : ''}</h2>
                            <Link to="/account/entries" className="rp-linkbtn">See all</Link>
                        </div>
                        <LoadState text="Loading your entries…" />
                        {history && entries.length === 0 && (
                            <Empty>
                                <BibTag number={null} />
                                <p>You have no entries yet. Your first bib goes here.</p>
                                <TagLink to="/register">Register for a ride</TagLink>
                            </Empty>
                        )}
                        {entries.map(e => <EntryCard key={e.groupId} entry={e} main={e === main} registeredNext={registeredNext} draft={draft} />)}
                    </section>

                    <div className="rp-stack rp-stack--wide">
                        <section className="rp-stack" aria-labelledby="rp-quick">
                            <div className="rp-section-head"><h2 id="rp-quick" className="rp-h2">Quick actions</h2></div>
                            <div className="rp-quick">
                                <Link to="/register"><LuPlus size={24} aria-hidden />Register</Link>
                                <Link to="/raffle/step/1"><LuTicket size={24} aria-hidden />Raffle</Link>
                                <Link to="/donate"><LuHeart size={24} aria-hidden />Donate</Link>
                                <Link to="/results"><LuTrophy size={24} aria-hidden />Results</Link>
                            </div>
                        </section>
                        <InstallCard />
                    </div>
                </div>
            </div>
        </>
    );
};

export default HomeScreen;
