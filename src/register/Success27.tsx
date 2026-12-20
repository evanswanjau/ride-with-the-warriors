/**
 * "You're in": the rider's bib number on the tag, then the team's numbers and the safety partner.
 * Bibs are given when payment lands; a team shows its shared base number.
 */
import { useEffect, useState } from 'react';
import fdsaLogo from '../assets/logos/fdsa-logo.png';
import { useCurrentEvent } from '../hooks/useCurrentEvent';
import { BibCard, BibTag, Card, Em, Eyebrow, TagButton } from '../kit';
import { registrationsApi } from '../publicApi';
import { rideDayLabel } from '../utils/eventDates';
import { calculateAge } from '../utils/registration';
import { Finish27 } from './Frame27';
import { LinkButton } from './ui';

interface SuccessRider { firstName: string; lastName: string; bibNumber: string | null; isCaptain: boolean; gender: string | null; dob: string | null }

interface SuccessRegistration {
    type?: string;
    circuitId?: string;
    bibNumber?: string | null;
    riders?: SuccessRider[];
    pricing?: { totalAmount: number };
}

const SuccessPage = ({ registrationId, onViewProfile, onDone }: { registrationId: string; onViewProfile: () => void; onDone: () => void }) => {
    const [registration, setRegistration] = useState<SuccessRegistration | null>(null);
    const [showMembers, setShowMembers] = useState(false);
    const [fdsaDismissed, setFdsaDismissed] = useState(false);
    const { event } = useCurrentEvent();

    useEffect(() => {
        registrationsApi.get(registrationId)
            .then(data => setRegistration(data.registration as unknown as SuccessRegistration))
            .catch(() => undefined);
    }, [registrationId]);

    const isTeam = registration?.type === 'team';
    const riders = registration?.riders ?? [];
    // A family's riders each have their own number, so all of them are shown at once.
    const isFamily = !isTeam && riders.length > 1;
    const members = isTeam || isFamily ? riders : [];
    const listOpen = isFamily || showMembers;
    const primaryBib = registration?.bibNumber ?? riders[0]?.bibNumber ?? null;
    const shownBib = primaryBib ? (isTeam ? primaryBib.split('-')[0] : primaryBib) : null;
    const circuit = event?.circuits.find(c => c.id === registration?.circuitId);
    const route = circuit ? `${circuit.id.toUpperCase()} · ${circuit.distanceKm} KM` : 'SEE YOU ON THE ROAD';

    return (
        <Finish27
            eyebrow={(registration?.pricing?.totalAmount ?? 0) > 0 ? 'Payment received' : 'Entry confirmed'}
            title={<>You're <Em>In!</Em></>}
            lead={(
                <span className="sx-subtitle">
                    Your place in <strong>{event ? `Ride With The Warriors ${event.year}` : 'Ride With The Warriors'}</strong> is confirmed. See you on the road.
                </span>
            )}
            tape={[rideDayLabel(event?.date ?? null), event?.location ?? null]}
            aside={(
                <>
                    <BibCard number={shownBib ?? '- - -'} top={isTeam ? 'TEAM BIB NUMBER' : isFamily ? `${(riders.find(r => r.bibNumber === primaryBib) ?? riders[0]).firstName.toUpperCase()}'S BIB NUMBER` : 'YOUR BIB NUMBER'} caption={shownBib ? route : 'ASSIGNING…'} tilt={-3} size={shownBib && shownBib.length <= 4 ? 'lg' : 'md'} />
                    <TagButton variant="gold" full onClick={onViewProfile}>View My Account</TagButton>
                    <TagButton variant="outline" full onClick={onDone}>Back to Home</TagButton>
                </>
            )}
        >
            {members.length > 0 && (
                <Card className="r27-card">
                    {isFamily ? <Eyebrow>Your family's bib numbers</Eyebrow> : (
                        <LinkButton onClick={() => setShowMembers(!showMembers)}>
                            {showMembers ? 'Hide Member Details' : `View All ${members.length} Member Details`}
                        </LinkButton>
                    )}
                    {listOpen && (
                        <ul className="r27-list">
                            {members.map((m, i) => {
                                const about = [m.isCaptain && 'Captain', m.gender && m.gender[0].toUpperCase() + m.gender.slice(1), m.dob && `${calculateAge(m.dob, event?.date)} on ride day`].filter(Boolean).join(' · ');
                                return (
                                    <li key={i} className="r27-row">
                                        <div>
                                            <p className="r27-name">{m.firstName} {m.lastName}</p>
                                            {about && <p className="r27-text">{about}</p>}
                                        </div>
                                        <BibTag number={m.bibNumber} />
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </Card>
            )}
            <p className="r27-text">We sent a confirmation to the registered email address. Keep your bib number: you'll need it on ride day.</p>
            {!fdsaDismissed && (
                <Card className="r27-fdsa">
                    <img src={fdsaLogo} alt="Flying Doctors Society of Africa" />
                    <div>
                        <Eyebrow>Recommended for all riders</Eyebrow>
                        <p className="r27-title">Get Emergency Medical Cover</p>
                    </div>
                    <div className="r27-actions">
                        <p className="r27-text">Evacuation membership from Flying Doctors Society of Africa: air rescue and emergency medical services on ride day and beyond.</p>
                        <a href="https://forms.office.com/r/HUT4VV2juN" target="_blank" rel="noopener noreferrer" className="k-tag k-tag--line">Enroll Now</a>
                        <LinkButton onClick={() => setFdsaDismissed(true)}>Dismiss</LinkButton>
                    </div>
                </Card>
            )}
        </Finish27>
    );
};

export default SuccessPage;
