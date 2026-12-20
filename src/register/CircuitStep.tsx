import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { highlightImgProps } from '../data/highlights';
import { useCurrentEvent } from '../hooks/useCurrentEvent';
import { ROUTES } from '../pages/home27/routes';
import { entriesApi } from '../publicApi';
import { useDraft } from './DraftContext';
import { chosenHeader, typesFor } from './fields';
import StepFrame from './StepFrame';
import { Choice, ErrorNote, StepFooter } from './ui';

/** The photo Home shows for this circuit. */
function CircuitPhoto({ id }: { id: string }) {
    const route = ROUTES.find(r => r.id === id);
    if (!route) return null;
    return <img {...highlightImgProps(route.photo, '84px')} alt="" className="r27-opt__photo" style={{ objectPosition: route.pos }} decoding="async" />;
}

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
        const ok = await save(() => entriesApi.saveHeader(chosenHeader(circuit.id, types[0], military)));
        if (ok) navigate(`${base}/riders`);
    };

    return (
        <StepFrame
            step={1}
            title="Choose Your Circuit"
            lead="Pick your distance. You can change it until you pay."
            footer={(
                <StepFooter
                    summary={circuit ? `${circuit.title} · ${circuit.distanceKm} KM` : 'No circuit selected'}
                    next={next} nextLabel="Continue to Registration" busy={busy} disabled={!circuit}
                />
            )}
        >
            <ErrorNote message={error} />
            <div className="r27-opts r27-opts--two" role="radiogroup" aria-label="Circuit">
                {circuits.map(c => (
                    <Choice
                        key={c.id} name="circuit" title={c.title} checked={selected === c.id} onChange={() => setSelected(c.id)}
                        above={<span className="r27-km"><b>{c.distanceKm}</b> KM</span>}
                        photo={<CircuitPhoto id={c.id} />}
                    >
                        {c.subtitle}
                        {selected === c.id && c.description && <span className="r27-opt__more">{c.description}</span>}
                    </Choice>
                ))}
            </div>
        </StepFrame>
    );
};

export default CircuitStep;
