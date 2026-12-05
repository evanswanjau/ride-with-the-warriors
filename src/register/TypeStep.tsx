import '../styles/registration/Step3RegistrationType.css';
import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import RegistrationTypeCard from '../components/registration/RegistrationTypeCard';
import RegistrationStepLayout from '../components/registration/ui/RegistrationStepLayout';
import { useCurrentEvent } from '../hooks/useCurrentEvent';
import { entriesApi, type EntryType, type EventCircuit } from '../publicApi';
import { cldUrl, galleryImage, siteImage } from '../utils/cloudinary';
import { useDraft } from './DraftContext';
import { typesFor } from './fields';
import { ErrorNote, StepFooter } from './ui';

const photo = (name: string) => cldUrl(galleryImage(`rwtw/2025/ride-with-the-warriors-2025/${name}`).publicId, 800);

function teamRules(c: EventCircuit): string[] {
    const { teamMinMembers: min, teamMaxMembers: max } = c;
    const size = min && max ? (min === max ? `Team must consist of ${min} riders.` : `Min of ${min} riders, max of ${max} riders.`) : null;
    return [size, c.teamRequiresFemale ? 'All teams must include at least one female rider.' : null].filter((r): r is string => !!r);
}

const COPY: Record<EntryType, { title: string; subtitle: string; description: string }> = {
    individual: { title: 'Individual Entry', subtitle: 'Solo Rider', description: 'Ride on your own entry and compete for individual glory in your category.' },
    team: { title: 'Team Entry', subtitle: 'Group Squad', description: 'Name your team and invite your riders by phone or email. Each fills in their own details; you pay for the team.' },
    family: { title: 'Family Group', subtitle: 'Fun & Fitness', description: 'Register your children (Cubs & Champs) under one guardian. Parents can ride too.' },
};

/** Step 2: individual, team or family, for circuits that take more than one. */
const TypeStep = () => {
    const { event } = useCurrentEvent();
    const { draft, military, base, save, busy, error } = useDraft();
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const circuitId = params.get('circuit') ?? draft?.circuitId ?? '';
    const circuit = event?.circuits.find(c => c.id === circuitId);
    const [type, setType] = useState<EntryType | ''>(draft?.circuitId === circuitId ? draft.type : '');

    if (!circuit) return <Navigate to={`${base}/circuit`} replace />;
    const types = typesFor(circuit, military);
    const image = (t: EntryType) => (t === 'family' ? cldUrl(siteImage('family').publicId, 800) : photo(`${circuit.id === 'family' ? 'blitz' : circuit.id}-${t}`));

    const next = async () => {
        if (!type) return;
        const ok = await save(() => entriesApi.saveHeader({ circuitId: circuit.id, type, teamName: draft?.teamName, ...(military ? { isMilitary: true } : {}) }));
        if (ok) navigate(`${base}/riders`);
    };

    return (
        <RegistrationStepLayout
            stepLabel="Step 2 of 4"
            title="Registration Type"
            subtitle={`Choose how you want to ride the ${circuit.title}.`}
            footer={<StepFooter onBack={() => navigate(`${base}/circuit`)} next={next} nextLabel="Continue" busy={busy} disabled={!type} />}
        >
            <ErrorNote message={error} />
            <div className="s3-wrapper">
                <div className="s3-grid" role="radiogroup" aria-label="Registration type">
                    {types.map(t => (
                        <RegistrationTypeCard
                            key={t}
                            id={t}
                            {...COPY[t]}
                            imageUrl={image(t)}
                            isSelected={type === t}
                            onSelect={id => setType(id as EntryType)}
                            rules={t === 'team' ? teamRules(circuit) : undefined}
                        />
                    ))}
                </div>
            </div>
        </RegistrationStepLayout>
    );
};

export default TypeStep;
