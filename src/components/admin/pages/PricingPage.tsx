import { LuUsers } from 'react-icons/lu';
import { useLocation } from 'react-router-dom';
import type { PricingCategory } from '../../../types';
import { circuitTitle, useCircuitOptions } from '../circuits';
import { usePricingCategories } from '../hooks/usePricingCategories';
import { inYear } from '../links';
import { hasRole } from '../roles';
import BackLink from '../ui/BackLink';
import { IconLink } from '../ui/Button';
import Facts from '../ui/Facts';
import { ErrorBanner } from '../ui/Feedback';
import { cap, kes } from '../ui/format';
import PageHeader from '../ui/PageHeader';
import { useAdminShell } from '../useAdminShell';
import Link from '../ui/Link';

/** Ages past this in a category mean "and over". */
const OLDEST = 100;

function agesOf({ minAge, maxAge }: PricingCategory): string {
    if (maxAge == null || maxAge >= OLDEST) return minAge ? `${minAge} and over` : 'Any age';
    return minAge ? `${minAge} to ${maxAge}` : `Under ${maxAge + 1}`;
}

/** What each category costs, who it is for and its bib numbers, by circuit. A category opens its riders. */
export default function PricingPage() {
    // Loads the current event too, so circuit names show.
    const order = useCircuitOptions().map(([id]) => id);
    const { admin, year, event } = useAdminShell();
    const here = useLocation();
    const state = { back: { to: `/admin/pricing${here.search}`, label: 'pricing', state: here.state } };
    const { categories, loading, error, reload } = usePricingCategories(year);
    const place = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
    const circuits = [...new Set(categories.map(c => c.circuitId))].sort((a, b) => place(a) - place(b));
    const riders = (circuit: string, category?: string) => inYear(`/admin/registrations?${new URLSearchParams({ circuit, ...(category ? { category } : {}) })}`, year);

    return (
        <>
            {error && <ErrorBanner message={error} onAction={reload} />}
            <BackLink />
            <PageHeader title="Pricing" />
            {categories.length === 0 && !error && <p className="ov-none">{loading ? 'Loading…' : `No categories${year ? ` for ${year}` : ''} yet.`}</p>}

            {circuits.map(id => (
                <section key={id} className="ov-panel" aria-labelledby={`pr-${id}`}>
                    <div className="ov-head"><h2 id={`pr-${id}`}>{cap(circuitTitle(id))}</h2><Link action className="ad-link" to={riders(id)} state={state}>All its riders</Link></div>
                    <div className="rg-list">
                        <table className="ad-table mn-table pr-table">
                            <thead>
                                <tr>
                                    <th className="ad-th">Category</th>
                                    <th className="ad-th">Ages</th>
                                    <th className="ad-th mn-amount">Price</th>
                                    <th className="ad-th">Bib numbers</th>
                                    <th className="ad-th">Notes</th>
                                    <th className="ad-th" aria-label="Actions" />
                                </tr>
                            </thead>
                            <tbody>
                                {categories.filter(c => c.circuitId === id).map(c => (
                                    <tr key={c.id ?? `${c.type}${c.categoryName}`} className="ad-tr">
                                        <td className="ad-td mn-who"><Link className="mn-name" to={riders(id, c.categoryName)} state={state} title={`See the riders in ${c.categoryName}`}><i className="pr-colour" style={{ background: c.hexColor }} title={`${c.colorCode} bib`} />{c.categoryName}</Link></td>
                                        <td className="ad-td mn-for">{c.type === 'family' ? 'Family' : agesOf(c)}</td>
                                        <td className="ad-td mn-amount">{kes(c.price)}<small className="mn-sub">{c.type === 'team' ? 'a team' : 'a rider'}</small></td>
                                        <td className="ad-td mn-code">{c.regRange}</td>
                                        <td className="ad-td pr-notes">{c.remarks}</td>
                                        <td className="ad-td mn-acts"><span className="ui-icons"><IconLink label={`See the riders in ${c.categoryName}`} tip="See riders" to={riders(id, c.categoryName)} state={state}><LuUsers aria-hidden /></IconLink></span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            ))}

            {event && (
                <section className="ov-panel" aria-labelledby="pr-event">
                    <div className="ov-head"><h2 id="pr-event">Raffle and hire bikes</h2><Link className="ad-link" to={inYear('/admin/events', year)} state={state}>{hasRole(admin, 'admin') ? 'Change on Events' : 'See Events'}</Link></div>
                    <Facts facts={[['Raffle ticket', kes(event.rafflePrice)], ['Hire bike', kes(event.bikeHirePrice)], ['Hire bikes', event.bikeStock?.toLocaleString() ?? 'No limit']]} />
                    <p className="cm-note">Entry prices are copied from the year before when a year is started. They cannot be changed in the admin yet.</p>
                </section>
            )}
        </>
    );
}
