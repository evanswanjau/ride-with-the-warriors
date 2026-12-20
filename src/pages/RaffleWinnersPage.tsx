/** Every raffle winner of the last finished ride, with the car at the top. */
import { useMemo, useRef, useState } from 'react';
import raffleData from '../assets/raffle.json';
import { PAST_EDITION } from '../config/edition';
import { PAST27 } from '../data/highlights';
import { Chip, Em, Section, TagButton, TextField } from '../kit';
import { displayName } from '../utils/maskName';
import PageHero from './page27/PageHero';
import { GrandPrize, Pager, PastLinks } from './page27/past';

/** The car: shown in the Grand Prize card and highlighted in the table. */
const GRAND_PRIZE_TICKET = 'AA130';

interface RaffleWinner {
    serial_number: number;
    item: string;
    raffle_number: string;
    name: string;
}

const RaffleWinnersPage = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 50;

    const filteredWinners = useMemo(() => {
        const winners = raffleData as RaffleWinner[];
        const query = searchQuery.trim().toLowerCase();
        if (!query) return winners;
        return winners.filter(winner =>
            winner.name.toLowerCase().includes(query) ||
            winner.raffle_number.toLowerCase().includes(query) ||
            winner.item.toLowerCase().includes(query)
        );
    }, [searchQuery]);

    const handleReset = () => {
        setSearchQuery('');
        setCurrentPage(1);
    };

    const grandPrize = (raffleData as RaffleWinner[]).find(w => w.raffle_number === GRAND_PRIZE_TICKET);

    const totalPages = Math.max(1, Math.ceil(filteredWinners.length / itemsPerPage));

    const list = useRef<HTMLDivElement>(null);
    const goToPage = (page: number) => {
        setCurrentPage(page);
        list.current?.scrollIntoView();
    };

    return (
        <>
            <PageHero
                photo={PAST27.raffle}
                position="60% 40%"
                eyebrow={`${PAST_EDITION.year} ride`}
                title={<>Raffle <Em>winners</Em></>}
                lead="Find your name, your ticket or a prize."
                tape={[PAST_EDITION.dateLabel, `${raffleData.length} winners`]}
            />
            <div className="k-root h27-page">
                {grandPrize && <GrandPrize item={grandPrize.item} ticket={grandPrize.raffle_number} winner={displayName(grandPrize.name)} />}

                <Section label="All winners">
                    <div className="k-wrap">
                        <div className="p27-filters p27-filters--one" role="search">
                            <TextField label="Search" placeholder="Search name, ticket or prize" value={searchQuery} onChange={(v) => { setSearchQuery(v); setCurrentPage(1); }} />
                            <TagButton variant="outline" onClick={handleReset}>Reset</TagButton>
                        </div>

                        <div ref={list} className="p27-list">
                            {filteredWinners.length === 0 ? (
                                <p className="p27-none">No winners found. Try another name or ticket.</p>
                            ) : (
                                <>
                                    {/* Laid out as blocks on phones (past27.css); the roles keep it a table for screen readers. */}
                                    <table className="p27-table winners-table" role="table" aria-label="Raffle winners">
                                        <thead role="rowgroup">
                                            <tr role="row">{['No.', 'Prize', 'Ticket', 'Name'].map((h) => <th key={h} role="columnheader" scope="col">{h}</th>)}</tr>
                                        </thead>
                                        <tbody role="rowgroup">
                                            {filteredWinners
                                                .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                                                .map((winner) => {
                                                    const grand = winner.raffle_number === GRAND_PRIZE_TICKET;
                                                    return (
                                                        <tr key={winner.serial_number} role="row" className={grand ? 'row-grand' : undefined}>
                                                            <td role="cell" className="serial-cell">{winner.serial_number}</td>
                                                            <td role="cell" className="item-cell">{winner.item}{grand && <span className="grand-badge"> <Chip>Car</Chip></span>}</td>
                                                            <td role="cell" className="raffle-cell">{winner.raffle_number}</td>
                                                            <td role="cell" className="name-cell">{displayName(winner.name)}</td>
                                                        </tr>
                                                    );
                                                })}
                                        </tbody>
                                    </table>
                                    <Pager page={currentPage} pages={totalPages} shown={Math.min(currentPage * itemsPerPage, filteredWinners.length)} total={filteredWinners.length} noun="winners" onPage={goToPage} />
                                </>
                            )}
                        </div>
                    </div>
                </Section>
                <PastLinks current="/raffle-winners" />
            </div>
        </>
    );
};

export default RaffleWinnersPage;
