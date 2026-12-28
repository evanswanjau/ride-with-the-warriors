import type { DashboardData } from '../../../adminTypes';
import { circuitColour } from '../circuitColour';
import type { LinkTo } from '../links';
import type { Back } from './BackLink';
import { circuitShort, kes } from './format';
import Ring from './Ring';
import Link from './Link';

/** Riders with a place, by circuit. Each name opens its riders. */
export default function CircuitRing({ circuits, to, state }: { circuits: DashboardData['circuits']; to: LinkTo; state: { back: Back } }) {
    const rows = circuits ?? [];
    const total = rows.reduce((n, c) => n + c.riders, 0);
    if (total === 0) return <p className="ov-none">No paid riders yet.</p>;
    return (
        <div className="an-circuits">
            <Ring size={176} middle={total.toLocaleString()} under="riders" parts={rows.map(c => ({ label: circuitShort(c.title), count: c.riders, fill: circuitColour(c.id) }))} />
            <ul className="an-rows">
                {rows.map(c => (
                    <li key={c.id}>
                        <span><i style={{ background: circuitColour(c.id) }} aria-hidden /><Link className="an-go" to={to('registrations', { status: 'PAID', circuit: c.id })} state={state}>{circuitShort(c.title)}</Link>{c.distanceKm !== null && <small>{c.distanceKm} km</small>}</span>
                        <b>{c.riders.toLocaleString()}</b>
                        {c.revenue !== undefined && <span>{kes(c.revenue)}</span>}
                    </li>
                ))}
            </ul>
        </div>
    );
}
