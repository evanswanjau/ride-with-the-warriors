/** The three results tables: team standings, team rosters (each rider's leg) and individual riders. */
import type { RiderResult, TeamRosterRider, TeamStanding } from './data';

export function TeamStandingsTable({ rows }: { rows: TeamStanding[] }) {
    return (
        <table className="results-table">
            <thead>
                <tr>
                    <th>Position</th>
                    <th>Team</th>
                    <th>Circuit</th>
                    <th>Average</th>
                    <th>Leg Times</th>
                </tr>
            </thead>
            <tbody>
                {rows.map((team, index) => (
                    <tr key={team.id} className={index % 2 === 0 ? 'row-even' : 'row-odd'}>
                        <td className="position-cell">
                            <span className="position-badge">{team.position}</span>
                        </td>
                        <td className="name-cell">{team.teamName}</td>
                        <td className="circuit-cell">{team.circuit}</td>
                        <td className="time-cell">{team.average}</td>
                        <td
                            className="legtimes-cell"
                            style={{
                                whiteSpace: 'normal',
                                overflow: 'visible',
                                textOverflow: 'clip',
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '6px',
                                minWidth: '220px',
                            }}
                        >
                            {team.legTimes.map((leg, legIndex) => (
                                <span
                                    key={legIndex}
                                    className="leg-time-badge"
                                    style={{
                                        whiteSpace: 'nowrap',
                                        padding: '2px 6px',
                                        borderRadius: '4px',
                                        background: 'rgba(0,0,0,0.06)',
                                        fontSize: '0.85em',
                                    }}
                                    title={`Leg ${legIndex + 1}`}
                                >
                                    L{legIndex + 1}: {leg}
                                </span>
                            ))}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

export function TeamRosterTable({ rows }: { rows: TeamRosterRider[] }) {
    return (
        <table className="results-table">
            <thead>
                <tr>
                    <th>Position</th>
                    <th>Rider Code</th>
                    <th>Name</th>
                    <th>Team</th>
                    <th>Circuit</th>
                    <th>Time</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
                {rows.map((rider, index) => (
                    <tr key={rider.id} className={index % 2 === 0 ? 'row-even' : 'row-odd'}>
                        <td className="position-cell">
                            <span className="position-badge">{rider.position}</span>
                        </td>
                        <td className="bib-cell">{rider.riderCode}</td>
                        <td className="name-cell" title={rider.name}>{rider.name}</td>
                        <td className="name-cell">{rider.teamName}</td>
                        <td className="circuit-cell">{rider.circuit}</td>
                        <td className="time-cell">{rider.time}</td>
                        <td className="status-cell">
                            <span className={`status-badge status-${rider.status.toLowerCase()}`}>
                                {rider.status}
                            </span>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

export function IndividualTable({ rows }: { rows: RiderResult[] }) {
    return (
        <table className="results-table">
            <colgroup>
                <col className="col-position" />
                <col className="col-bib" />
                <col className="col-name" />
                <col className="col-circuit" />
                <col className="col-category" />
                <col className="col-time" />
                <col className="col-status" />
            </colgroup>
            <thead>
                <tr>
                    <th>Position</th>
                    <th>Bib Number</th>
                    <th>Name</th>
                    <th>Circuit</th>
                    <th>Category</th>
                    <th>Time</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
                {rows.map((result, index) => (
                    <tr key={result.id} className={index % 2 === 0 ? 'row-even' : 'row-odd'}>
                        <td className="position-cell">
                            <span className="position-badge">{result.position}</span>
                        </td>
                        <td className="bib-cell">{result.bibNumber}</td>
                        <td className="name-cell" title={result.name}>{result.name}</td>
                        <td className="circuit-cell">{result.circuit}</td>
                        <td className="category-cell">{result.category}</td>
                        <td className="time-cell">{result.time}</td>
                        <td className="status-cell">
                            <span className={`status-badge status-${result.status.toLowerCase()}`}>
                                {result.status}
                            </span>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
