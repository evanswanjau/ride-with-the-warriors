import '../../styles/registration/SuccessPage.css';
import { useState, useEffect } from 'react';
import {
    AiOutlineCheck,
    AiOutlineBarcode,
    AiOutlineUp,
    AiOutlineDown,
    AiOutlineIdcard,
    AiOutlineHome,
    AiOutlineTrophy,
    AiOutlineClose,
} from 'react-icons/ai';
import fdsaLogo from '../../assets/logos/fdsa-logo.png';
import Confetti from 'react-confetti';
import { calculateAge } from '../../utils/registration';
import { registrationsApi } from '../../publicApi';
import { useCurrentEvent } from '../../hooks/useCurrentEvent';

interface SuccessPageProps {
    registrationId: string;
    onViewProfile: () => void;
    onDone: () => void;
}

interface SuccessRider { firstName: string; lastName: string; bibNumber: string | null; isCaptain: boolean; gender: string | null; dob: string | null }

interface SuccessRegistration {
    type?: string;
    bibNumber?: string | null;
    riders?: SuccessRider[];
    [key: string]: unknown;
}

const SuccessPage = ({ registrationId, onViewProfile, onDone }: SuccessPageProps) => {
    const [windowSize, setWindowSize] = useState({ width: window.innerWidth, height: window.innerHeight });
    const [registration, setRegistration] = useState<SuccessRegistration | null>(null);
    const [showMembers, setShowMembers] = useState(false);
    const [fdsaDismissed, setFdsaDismissed] = useState(false);
    const { event } = useCurrentEvent();
    const eventName = event ? `Ride With The Warriors ${event.year}` : 'Ride With The Warriors';

    useEffect(() => {
        const handleResize = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight });
        window.addEventListener('resize', handleResize);

        registrationsApi.get(registrationId)
            .then(data => setRegistration(data.registration as unknown as SuccessRegistration))
            .catch(() => undefined);

        return () => window.removeEventListener('resize', handleResize);
    }, [registrationId]);

    const isTeam = registration?.type === 'team';
    const riders: SuccessRider[] = registration?.riders || [];
    const members = isTeam ? riders : [];
    // Bibs are assigned when payment lands; teams show their shared base number.
    const primaryBib: string | null = registration?.bibNumber ?? riders[0]?.bibNumber ?? null;
    const shownBib = primaryBib ? (isTeam ? primaryBib.split('-')[0] : primaryBib) : null;

    return (
        <div style={{ overflowX: 'hidden' }}>

            <Confetti
                width={windowSize.width}
                height={windowSize.height}
                recycle={false}
                numberOfPieces={220}
                colors={['#4caf50', '#2d6a2d', '#f59e0b', '#ffffff', '#a3e635']}
            />

            <div className="sx-page">
                <div className="sx-inner">

                    {/* ── Label row ── */}
                    <div className="sx-label-row">
                        <div className="sx-label-line" />
                        <span className="sx-eyebrow">Payment Confirmed</span>
                        <div className="sx-label-line" />
                    </div>

                    {/* ── Check icon ── */}
                    <div className="sx-check-wrap">
                        <div className="sx-check-outer">
                            <AiOutlineCheck className="sx-check-icon" />
                        </div>
                    </div>

                    {/* ── Title ── */}
                    <h1 className="sx-title">
                        You're <span>In!</span>
                    </h1>
                    <p className="sx-subtitle">
                        Payment received. Your registration for{' '}
                        <strong>{eventName}</strong> is confirmed.
                        See you on the road.
                    </p>

                    {/* ── ID Card Panel ── */}
                    <div className="sx-id-panel">
                        {/* Top strip */}
                        <div className="sx-id-top">
                            <div>
                                <div className="sx-id-top-label">
                                    {isTeam ? 'Team Bib Number' : 'Your Bib Number'}
                                </div>
                            </div>
                            <AiOutlineTrophy className="sx-id-trophy" />
                        </div>

                        {/* ID number */}
                        <div className="sx-id-body">
                            <AiOutlineBarcode className="sx-id-barcode" />
                            <span className="sx-id-number">{shownBib ?? 'Assigning…'}</span>
                        </div>

                        {/* Perforated separator */}
                        <div className="sx-id-perf">
                            <div className="sx-id-notch" />
                            <div className="sx-id-perf-line" />
                            <div className="sx-id-notch" />
                        </div>

                        {/* Team members */}
                        {isTeam && members.length > 0 && (
                            <div className="sx-members-section">
                                <button className="sx-members-toggle" onClick={() => setShowMembers(!showMembers)}>
                                    {showMembers ? <AiOutlineUp /> : <AiOutlineDown />}
                                    {showMembers ? 'Hide Member Details' : `View All ${members.length} Member Details`}
                                </button>

                                {showMembers && (
                                    <div className="sx-members-list">
                                        {members.map((m, idx: number) => (
                                            <div key={idx} className="sx-member-card">
                                                <div>
                                                    <div className="sx-member-name">
                                                        {m.firstName} {m.lastName}
                                                        {m.isCaptain && <span className="sx-member-captain">Captain</span>}
                                                    </div>
                                                    <div className="sx-member-reg">
                                                        {m.bibNumber || 'Bib pending'}
                                                    </div>
                                                </div>
                                                <div className="sx-member-meta">
                                                    <div>{m.gender}</div>
                                                    <div>{calculateAge(m.dob ?? '')} yrs</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* ── CTAs ── */}
                    <div className="sx-ctas">
                        <button onClick={onViewProfile} className="sx-btn-primary">
                            <AiOutlineIdcard />
                            View My Account
                        </button>
                        <button onClick={onDone} className="sx-btn-ghost">
                            <AiOutlineHome />
                            Back to Home
                        </button>
                    </div>

                    {/* ── Flying Doctors Safety Card ── */}
                    {!fdsaDismissed && (
                        <div className="sx-fdsa-card">
                            <button className="sx-fdsa-dismiss" onClick={() => setFdsaDismissed(true)} aria-label="Dismiss">
                                <AiOutlineClose />
                            </button>
                            <div className="sx-fdsa-eyebrow">Recommended for All Participants</div>
                            <div className="sx-fdsa-body">
                                <img src={fdsaLogo} alt="Flying Doctors Society of Africa" className="sx-fdsa-logo" />
                                <div className="sx-fdsa-content">
                                    <div className="sx-fdsa-title">Get Emergency Medical Cover</div>
                                    <p className="sx-fdsa-text">
                                        Flying Doctors Society of Africa recommends all {event ? `RWTW ${event.year}` : 'RWTW'} participants enroll in evacuation membership — air rescue and emergency medical services on race day and beyond.
                                    </p>
                                    <a
                                        href="https://forms.office.com/r/HUT4VV2juN"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="sx-fdsa-btn"
                                    >
                                        Enroll Now →
                                    </a>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ── Caption ── */}
                    <p className="sx-caption">
                        A confirmation email has been sent to the registered email address.<br />
                        Save your Registration ID — you'll need it on race day.
                    </p>

                </div>
            </div>
        </div>
    );
};

export default SuccessPage;