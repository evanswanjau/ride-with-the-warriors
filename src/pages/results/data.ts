/** The 2026 results file, parsed into individual rows, team standings and team rosters. */
import resultsData from '../../assets/results.json';

export interface RiderResult {
    id: string;
    bibNumber: string;
    name: string;
    circuit: string;
    category: string;
    time: string;
    position: number | string | null;
    status: string;
}

export interface TeamStanding {
    id: string;
    circuit: 'Blitz' | 'Recon';
    teamName: string;
    position: string;
    average: string;
    legTimes: string[];
}

export interface TeamRosterRider {
    id: string;
    circuit: 'Blitz' | 'Recon';
    teamName: string;
    riderCode: string;
    name: string;
    position: number | string | null;
    time: string;
    status: string;
}

export type GenderFilter = 'All' | 'Male' | 'Female';
export type CircuitFilter = 'All' | 'Blitz' | 'Recon' | 'Corporate' | 'Kids';
export type ResultType = 'Individual' | 'Team';

// The raw category keys look like "BLITZ I FEMALE", "RECON MALE", "CORPORATE FEMALE".
// Circuit is always the first word.
export const getCircuitFromCategory = (category: string): CircuitFilter | 'Other' => {
    if (/^BLITZ/i.test(category)) return 'Blitz';
    if (/^RECON/i.test(category)) return 'Recon';
    if (/^CORPORATE/i.test(category)) return 'Corporate';
    if (/^KIDS/i.test(category)) return 'Kids';
    return 'Other';
};

// Check the female pattern first since "Women's" contains "men".
export const getCategoryGender = (category: string): 'Male' | 'Female' | 'Other' => {
    if (/women|ladies|female/i.test(category)) return 'Female';
    if (/\bmen'?s?\b|male/i.test(category)) return 'Male';
    return 'Other';
};

const TEAM_KEYS: Record<string, 'Blitz' | 'Recon'> = {
    'BLITZ TEAM': 'Blitz',
    'RECON TEAM': 'Recon',
};

interface RawTeamCategory {
    overall_standings?: { team_name: string; position: string; average: string; leg_times?: string[] }[];
    detailed_summary?: { team: string; rider_code?: string; first_name: string; last_name: string; position: number | string | null; time?: string }[];
}

interface RawRider {
    bib_number?: string;
    first_name: string;
    last_name: string;
    time?: string;
    status?: string;
    position: number | string | null;
    [key: string]: unknown;
}

/** Parses the raw JSON into three clean shapes: individual rider rows, team standings rows,
 * and team roster rows (each rider's leg within a team). */
export function parseResults() {
    const data = resultsData as unknown as Record<string, RawTeamCategory | RawRider[]>;
    const individualResults: RiderResult[] = [];
    const individualCategories: string[] = [];
    const teamStandings: TeamStanding[] = [];
    const teamRoster: TeamRosterRider[] = [];

    Object.keys(data).forEach(category => {
        if (category in TEAM_KEYS) {
            const circuit = TEAM_KEYS[category];
            const categoryData = data[category] as RawTeamCategory;

            (categoryData.overall_standings || []).forEach((team, index: number) => {
                teamStandings.push({
                    id: `${category}-standing-${index}`,
                    circuit,
                    teamName: team.team_name,
                    position: team.position,
                    average: team.average,
                    legTimes: team.leg_times || [],
                });
            });

            (categoryData.detailed_summary || []).forEach((rider, index: number) => {
                teamRoster.push({
                    id: `${category}-rider-${index}`,
                    circuit,
                    teamName: rider.team,
                    riderCode: rider.rider_code || '',
                    name: `${rider.first_name} ${rider.last_name}`,
                    position: rider.position,
                    time: rider.time || '0.00',
                    status: rider.position === 'DQ' ? 'DQ' : (rider.position ? 'Finished' : 'DNS'),
                });
            });
            return;
        }

        const categoryData = data[category];
        if (Array.isArray(categoryData)) {
            individualCategories.push(category);
            categoryData.forEach((rider, index: number) => {
                individualResults.push({
                    id: `${category}-${index}`,
                    bibNumber: rider.bib_number || '',
                    name: `${rider.first_name} ${rider.last_name}`,
                    circuit: getCircuitFromCategory(category),
                    category,
                    time: rider.time || '0.00',
                    position: rider.position,
                    // Kids entries carry an explicit status (their race is lap-based,
                    // so a rider can finish without a ranked position).
                    status: rider.status || (rider.position === 'DQ' ? 'DQ' : (rider.position ? 'Finished' : 'DNS')),
                });
            });
        }
    });

    return { individualResults, individualCategories, teamStandings, teamRoster };
}
