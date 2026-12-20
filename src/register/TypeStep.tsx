import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { highlightImgProps, HOME27, PAGES27, type Highlight } from '../data/highlights';
import { useCurrentEvent } from '../hooks/useCurrentEvent';
import { entriesApi, type EntryType, type EventCircuit } from '../publicApi';
import { useDraft } from './DraftContext';
import { chosenHeader, typesFor } from './fields';
import StepFrame from './StepFrame';
import { Choice, ErrorNote, StepFooter } from './ui';

function teamRules(c: EventCircuit): string[] {
    const { teamMinMembers: min, teamMaxMembers: max } = c;
    const size = min && max ? (min === max ? `Team must consist of ${min} riders.` : `Min of ${min} riders, max of ${max} riders.`) : null;
    return [size, c.teamRequiresFemale ? 'All teams must include at least one female rider.' : null].filter((r): r is string => !!r);
}

const COPY: Record<EntryType, { title: string; text: string; photo: Highlight }> = {
    individual: { title: 'Individual Entry', text: 'One rider, one bib.', photo: HOME27.recon },
    team: { title: 'Team Entry', text: 'Name your team and invite your riders. Pay together, or each for themselves.', photo: PAGES27.peloton },
    family: { title: 'Family Group', text: 'Children ride with a parent or guardian. Parents can ride too.', photo: HOME27.family },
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

    const next = async () => {
        if (!type) return;
        const ok = await save(() => entriesApi.saveHeader(chosenHeader(circuit.id, type, military)));
        if (ok) navigate(`${base}/riders`);
    };

    return (
        <StepFrame
            step={2}
            title="Registration Type"
            lead={`${circuit.title} · ${circuit.distanceKm} KM`}
            footer={(
                <StepFooter
                    summary={type ? COPY[type].title : 'Who is entering?'}
                    onBack={() => navigate(`${base}/circuit`)} next={next} nextLabel="Continue" busy={busy} disabled={!type}
                />
            )}
        >
            <ErrorNote message={error} />
            <div className="r27-opts" role="radiogroup" aria-label="Registration type">
                {types.map(t => (
                    <Choice
                        key={t} name="entry-type" title={COPY[t].title} checked={type === t} onChange={() => setType(t)}
                        photo={<img {...highlightImgProps(COPY[t].photo, '84px')} alt="" className="r27-opt__photo" decoding="async" />}
                    >
                        {COPY[t].text}
                        {t === 'team' && teamRules(circuit).map(rule => <span key={rule} className="r27-opt__more">{rule}</span>)}
                    </Choice>
                ))}
            </div>
        </StepFrame>
    );
};

export default TypeStep;
