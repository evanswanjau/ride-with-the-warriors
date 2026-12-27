import { QRCodeCanvas } from 'qrcode.react';
import { Link } from 'react-router-dom';
import type { AdminRegistration } from '../../adminTypes';
import type { PricingCategory } from '../../types';
import { SITE_URL } from '../../config';
import { inYear } from './links';
import { fullName } from './pages/registrationFields';
import './bibs.css';

interface Props {
    riders: AdminRegistration[];
    /** For the colour of each category. */
    categories: PricingCategory[];
    year: number | undefined;
    /** Carries the way back to the list. */
    state: unknown;
}

/** What the bib says under the name: the team or the circuit, and the category. */
function groupLine(r: AdminRegistration): string {
    if (r.type !== 'team') return `${r.circuitId} - ${r.category}`;
    const team = r.teamName || 'Team';
    return `${team.length > 22 ? `${team.slice(0, 19)}...` : team} - ${r.category}`;
}

/** The bibs as they look on paper; each opens its rider. */
export default function AdminBibVisual({ riders, categories, year, state }: Props) {
    return (
        <ul className="ad-bib-grid">
            {riders.map(r => {
                const bib = r.bibNumber ?? '';
                const colour = categories.find(c => c.categoryName === r.category && c.circuitId === r.circuitId)?.hexColor || '#000000';
                return (
                    <li key={r.id}>
                        <Link className="ad-bib-card" to={inYear(`/admin/registrations/${r.id}`, year)} state={state} aria-label={`Bib ${bib}, ${fullName(r)}`}>
                            <span className="ad-bib-band" style={{ backgroundColor: colour }} />
                            <span className="ad-bib-num" style={{ fontSize: `${Math.min(100, Math.max(40, Math.floor(400 / (bib.length || 1))))}px` }}>{bib}</span>
                            <span className="ad-bib-foot" style={{ backgroundColor: colour }}>
                                <span>
                                    <b>Ride With The Warriors {r.eventYear ?? year}</b>
                                    <strong>{r.firstName} {r.lastName}</strong>
                                    <small>{groupLine(r)}</small>
                                </span>
                                <i><QRCodeCanvas value={`${SITE_URL}/profile/${bib}`} size={40} level="H" /></i>
                            </span>
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}
