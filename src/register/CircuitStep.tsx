import '../styles/registration/Step2ChooseCircuit.css';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CircuitCard from '../components/registration/CircuitCard';
import RegistrationStepLayout from '../components/registration/ui/RegistrationStepLayout';
import { CIRCUIT_HIGHLIGHTS, type Highlight } from '../data/highlights';
import { useCurrentEvent } from '../hooks/useCurrentEvent';
import { entriesApi } from '../publicApi';
import { useDraft } from './DraftContext';
import { typesFor } from './fields';
import { ErrorNote } from './ui';

const imageOf = (id: string): Highlight | undefined => (CIRCUIT_HIGHLIGHTS as Record<string, Highlight | undefined>)[id];

/** Step 1: the circuit, from the current event. A circuit with one entry type skips step 2. */
const CircuitStep = () => {
    const { event } = useCurrentEvent();
    const { draft, military, base, save, busy, error } = useDraft();
    const navigate = useNavigate();
    const circuits = [...(event?.circuits ?? [])].sort((a, b) => a.sortOrder - b.sortOrder).filter(c => typesFor(c, military).length > 0);
    const [selected, setSelected] = useState(draft?.circuitId ?? '');
    const circuit = circuits.find(c => c.id === selected);

    const next = async () => {
        if (!circuit) return;
        const types = typesFor(circuit, military);
        if (types.length > 1) {
            navigate(`${base}/type?circuit=${encodeURIComponent(circuit.id)}`);
            return;
        }
        const ok = await save(() => entriesApi.saveHeader({ circuitId: circuit.id, type: types[0], teamName: draft?.teamName, ...(military ? { isMilitary: true } : {}) }));
        if (ok) navigate(`${base}/riders`);
    };

    return (
        <RegistrationStepLayout
            stepLabel="Step 1 of 4"
            title="Choose Your Circuit"
            subtitle="Select the course that matches your pace and ambition."
            footer={(
                <>
                    <div className="s2-selected-summary">
                        {circuit ? (
                            <>
                                <div className="s2-summary-dot" />
                                <span className="s2-summary-label">Selected:</span>
                                <span className="s2-summary-value">{circuit.title}</span>
                                <span className="s2-summary-dist">{circuit.distanceKm} KM</span>
                            </>
                        ) : <span className="s2-summary-none">No circuit selected</span>}
                    </div>
                    <button className={`s2-cta-btn${!circuit ? ' s2-cta-disabled' : ''}`} onClick={next} disabled={!circuit || busy} type="button">
                        <span className="s2-cta-shimmer" />
                        <span>{busy ? 'Saving…' : 'Continue to Registration'}</span>
                    </button>
                </>
            )}
        >
            <ErrorNote message={error} />
            <div className="s2-wrapper">
                <div className="s2-grid" role="radiogroup" aria-label="Circuit">
                    {circuits.map((c, i) => (
                        <CircuitCard
                            key={c.id}
                            id={c.id}
                            title={c.title}
                            distance={`${c.distanceKm} KM`}
                            subtitle={c.subtitle ?? ''}
                            description={c.description ?? ''}
                            image={imageOf(c.id)}
                            eager={i < 2}
                            isSelected={selected === c.id}
                            onSelect={setSelected}
                            isCompetitive={c.isCompetitive}
                        />
                    ))}
                </div>
            </div>
        </RegistrationStepLayout>
    );
};

export default CircuitStep;
