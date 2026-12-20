/**
 * The three results tables: team standings, team rosters (each rider's leg) and individual riders.
 * On phones page27/past27.css turns each row into a block (place, name, time, small facts below), so nothing
 * scrolls sideways. The roles keep it a table for screen readers while it is laid out that way.
 */
import type { ReactNode } from 'react';
import type { RiderResult, TeamRosterRider, TeamStanding } from './data';

const Table = ({ label, heads, children }: { label: string; heads: string[]; children: ReactNode }) => (
    <table className="p27-table results-table" role="table" aria-label={label}>
        <thead role="rowgroup"><tr role="row">{heads.map((h) => <th key={h} role="columnheader" scope="col">{h}</th>)}</tr></thead>
        <tbody role="rowgroup">{children}</tbody>
    </table>
);

const Cell = ({ className, children }: { className: string; children: ReactNode }) => <td role="cell" className={className}>{children}</td>;

/** 1 to 3 on yellow; a dash when the rider has no place. */
const Place = ({ value }: { value: number | string | null }) => (
    <Cell className="position-cell"><b className={['1', '2', '3'].includes(String(value)) ? 'p27-top3' : undefined}>{value || '–'}</b></Cell>
);

/** The file writes "0.00" or "-" for riders without a time. */
const Time = ({ value }: { value: string }) => <Cell className="time-cell">{value === '0.00' || value === '-' ? '–' : value}</Cell>;

const Status = ({ value }: { value: string }) => <Cell className={`status-cell status-${value.toLowerCase()}`}>{value}</Cell>;

export function TeamStandingsTable({ rows }: { rows: TeamStanding[] }) {
    return (
        <Table label="Team standings" heads={['Place', 'Team', 'Circuit', 'Average', 'Leg times']}>
            {rows.map((team) => (
                <tr key={team.id} role="row">
                    <Place value={team.position} />
                    <Cell className="name-cell">{team.teamName}</Cell>
                    <Cell className="circuit-cell">{team.circuit}</Cell>
                    <Time value={team.average} />
                    <Cell className="legtimes-cell">{team.legTimes.map((leg, i) => <span key={i}>L{i + 1} {leg}</span>)}</Cell>
                </tr>
            ))}
        </Table>
    );
}

export function TeamRosterTable({ rows }: { rows: TeamRosterRider[] }) {
    return (
        <Table label="Team riders" heads={['Place', 'Rider code', 'Name', 'Team', 'Circuit', 'Time', 'Status']}>
            {rows.map((rider) => (
                <tr key={rider.id} role="row">
                    <Place value={rider.position} />
                    <Cell className="code-cell">{rider.riderCode}</Cell>
                    <Cell className="name-cell">{rider.name}</Cell>
                    <Cell className="team-cell">{rider.teamName}</Cell>
                    <Cell className="circuit-cell">{rider.circuit}</Cell>
                    <Time value={rider.time} />
                    <Status value={rider.status} />
                </tr>
            ))}
        </Table>
    );
}

export function IndividualTable({ rows }: { rows: RiderResult[] }) {
    return (
        <Table label="Rider results" heads={['Place', 'Bib', 'Name', 'Circuit', 'Category', 'Time', 'Status']}>
            {rows.map((result) => (
                <tr key={result.id} role="row">
                    <Place value={result.position} />
                    <Cell className="bib-cell">{result.bibNumber}</Cell>
                    <Cell className="name-cell">{result.name}</Cell>
                    {/* The category starts with the circuit's name, so phones leave this one out. */}
                    <Cell className="circuit-cell p27-wideonly">{result.circuit}</Cell>
                    <Cell className="category-cell">{result.category}</Cell>
                    <Time value={result.time} />
                    <Status value={result.status} />
                </tr>
            ))}
        </Table>
    );
}
