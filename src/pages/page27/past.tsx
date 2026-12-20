/** Pieces the past-ride pages share: page buttons under a long list, the car winner, links to the other pages. */
import type { ReactNode } from 'react';
import { ARCHIVE, PAST_EDITION } from '../../config/edition';
import { BibCard, Eyebrow, GiantType, Headline, Section, TagButton, TagLink } from '../../kit';
import './past27.css';

export const Pager = ({ page, pages, shown, total, noun, onPage }: {
    page: number; pages: number; shown: number; total: number; noun: string; onPage: (page: number) => void;
}) => (
    <div className="p27-pager">
        <p>Showing {shown} of {total} {noun}</p>
        {pages > 1 && (
            <div>
                <TagButton variant="outline" small disabled={page === 1} onClick={() => onPage(page - 1)}>Previous</TagButton>
                <span>Page {page} of {pages}</span>
                <TagButton variant="outline" small disabled={page === pages} onClick={() => onPage(page + 1)}>Next</TagButton>
            </div>
        )}
    </div>
);

/** The car and the ticket that won it. The name must already be masked. */
export const GrandPrize = ({ item, ticket, winner, children }: { item: string; ticket: string; winner: string; children?: ReactNode }) => (
    <Section tone="dark" className="p27-prize" label="Grand prize">
        <GiantType text="One ticket · One chance · " seconds={70} className="h27-low" />
        <div className="k-wrap h27-split" data-testid="grand-prize">
            <div className="h27-stack">
                <Eyebrow>Grand Prize</Eyebrow>
                <Headline size="section">{item}</Headline>
                <p>Won by <strong data-testid="car-winner">{winner}</strong></p>
                {children}
            </div>
            <div data-testid="car-ticket"><BibCard top="WINNING TICKET" number={ticket} caption={`RAFFLE ${PAST_EDITION.year}`} size="md" /></div>
        </div>
    </Section>
);

const PAGES = [
    { to: ARCHIVE.recap, label: 'Highlights' },
    { to: ARCHIVE.photos, label: 'Photos' },
    { to: '/results', label: 'Race results' },
    { to: '/raffle-winners', label: 'Raffle winners' },
];

/** The last band of a past-ride page: the other ones. */
export const PastLinks = ({ current }: { current: string }) => (
    <Section tone="dark" label={`More from ${PAST_EDITION.year}`}>
        <div className="k-wrap h27-split">
            <div className="h27-stack"><Eyebrow>Past rides</Eyebrow><Headline size="section">More from {PAST_EDITION.year}</Headline></div>
            <div className="p27-go p27-go--row">
                {PAGES.filter((p) => p.to !== current).map((p) => <TagLink key={p.to} to={p.to} variant="outline">{p.label}</TagLink>)}
            </div>
        </div>
    </Section>
);
