import { circuitColour } from '../circuitColour';
import { circuitShort } from './format';

/** A circuit's short name after a dot in its colour. */
export default function CircuitName({ circuit }: { circuit: string | null | undefined }) {
    return <span className="ad-circuit"><i style={{ background: circuitColour(circuit) }} aria-hidden />{circuitShort(circuit)}</span>;
}
