/** Race results of the last finished ride: search and filter riders or teams. */
import { useMemo, useRef, useState } from 'react';
import { PAST_EDITION } from '../config/edition';
import { PAST27 } from '../data/highlights';
import { Em, Section, SelectField, TagButton, TextField } from '../kit';
import PageHero from './page27/PageHero';
import { Pager, PastLinks } from './page27/past';
import { getCategoryGender, getCircuitFromCategory, parseResults, type CircuitFilter, type GenderFilter, type ResultType, type RiderResult, type TeamRosterRider, type TeamStanding } from './results/data';
import { IndividualTable, TeamRosterTable, TeamStandingsTable } from './results/ResultsTables';

const CIRCUITS = [['Blitz', 'Blitz'], ['Recon', 'Recon'], ['Corporate', 'Corporate'], ['Kids', 'Kids']] as const;
/** The select's first, empty choice stands for the default filter. */
const pick = (value: string, normal: string) => (value === normal ? '' : value);

const ResultsPage = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCircuit, setSelectedCircuit] = useState<CircuitFilter>('All');
    const [selectedType, setSelectedType] = useState<ResultType>('Individual');
    const [selectedGender, setSelectedGender] = useState<GenderFilter>('All');
    const [selectedCategory, setSelectedCategory] = useState<string>('All');
    const [teamView, setTeamView] = useState<'Overall' | 'Detailed'>('Overall');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 20;

    const { individualResults, individualCategories, teamStandings, teamRoster } = useMemo(() => parseResults(), []);

    const circuitsWithTeams = useMemo(() => {
        const set = new Set(teamStandings.map(t => t.circuit));
        return set;
    }, [teamStandings]);

    const handleReset = () => {
        setSearchQuery('');
        setSelectedCircuit('All');
        setSelectedType('Individual');
        setSelectedGender('All');
        setSelectedCategory('All');
        setCurrentPage(1);
    };

    const handleCircuitChange = (circuit: CircuitFilter) => {
        setSelectedCircuit(circuit);
        setSelectedCategory('All');
        // Kids is a single mixed category, so a gender filter would hide everyone.
        if (circuit === 'Kids') setSelectedGender('All');
        // Corporate and Kids have no team results, so force Individual if it's selected there.
        if (circuit === 'Corporate' || circuit === 'Kids') setSelectedType('Individual');
        setCurrentPage(1);
    };

    const handleTypeChange = (type: ResultType) => {
        setSelectedType(type);
        setSelectedCategory('All');
        setSelectedGender('All');
        setTeamView('Overall');
        setCurrentPage(1);
    };

    const handleTeamViewChange = (view: 'Overall' | 'Detailed') => {
        setTeamView(view);
        setCurrentPage(1);
    };

    const handleGenderChange = (gender: GenderFilter) => {
        setSelectedGender(gender);
        setSelectedCategory('All');
        setCurrentPage(1);
    };

    // --- Individual view ---
    const visibleCategories = individualCategories.filter(category =>
        (selectedCircuit === 'All' || getCircuitFromCategory(category) === selectedCircuit) &&
        (selectedGender === 'All' || getCategoryGender(category) === selectedGender)
    );

    const filteredIndividual = useMemo(() => {
        let filtered = individualResults;

        if (selectedCircuit !== 'All') {
            filtered = filtered.filter(r => r.circuit === selectedCircuit);
        }
        if (selectedGender !== 'All') {
            filtered = filtered.filter(r => getCategoryGender(r.category) === selectedGender);
        }
        if (selectedCategory !== 'All') {
            filtered = filtered.filter(r => r.category === selectedCategory);
        }
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(r =>
                r.name.toLowerCase().includes(query) || r.bibNumber.toLowerCase().includes(query)
            );
        }
        return filtered;
    }, [individualResults, selectedCircuit, selectedGender, selectedCategory, searchQuery]);

    // --- Team view ---
    const filteredTeamStandings = useMemo(() => {
        let filtered = teamStandings.filter(t => selectedCircuit === 'All' || t.circuit === selectedCircuit);
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(t => t.teamName.toLowerCase().includes(query));
        }
        return filtered;
    }, [teamStandings, selectedCircuit, searchQuery]);

    const filteredTeamRoster = useMemo(() => {
        let filtered = teamRoster.filter(r => selectedCircuit === 'All' || r.circuit === selectedCircuit);
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(r =>
                r.name.toLowerCase().includes(query) ||
                r.riderCode.toLowerCase().includes(query) ||
                r.teamName.toLowerCase().includes(query)
            );
        }
        return filtered;
    }, [teamRoster, selectedCircuit, searchQuery]);

    const isTeamView = selectedType === 'Team';
    const showTeamStandings = isTeamView && teamView === 'Overall';
    const showTeamRoster = isTeamView && teamView === 'Detailed';

    const activeList: (RiderResult | TeamStanding | TeamRosterRider)[] = showTeamRoster
        ? filteredTeamRoster
        : showTeamStandings
            ? filteredTeamStandings
            : filteredIndividual;

    const totalPages = Math.max(1, Math.ceil(activeList.length / itemsPerPage));
    const pageSlice = activeList.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const list = useRef<HTMLDivElement>(null);
    const goToPage = (page: number) => {
        setCurrentPage(page);
        list.current?.scrollIntoView();
    };
    const noTeams = selectedCircuit === 'Corporate' || selectedCircuit === 'Kids' || (selectedCircuit === 'All' && circuitsWithTeams.size === 0);

    return (
        <>
            <PageHero
                photo={PAST27.results}
                position="55% 40%"
                eyebrow={`${PAST_EDITION.year} ride`}
                title={<>Race <Em>results</Em></>}
                lead="Find a rider, a bib number or a team."
                tape={[PAST_EDITION.dateLabel, 'Riders', 'Teams']}
            />
            <div className="k-root h27-page">
                <Section label="Results">
                    <div className="k-wrap">
                        <div className="p27-filters" role="search">
                            <TextField
                                label="Search"
                                placeholder={isTeamView ? 'Search team or rider name' : 'Search name or bib number'}
                                value={searchQuery}
                                onChange={(v) => { setSearchQuery(v); setCurrentPage(1); }}
                            />
                            <SelectField label="Circuit" placeholder="All circuits" options={CIRCUITS} value={pick(selectedCircuit, 'All')} onChange={(v) => handleCircuitChange((v || 'All') as CircuitFilter)} />
                            <fieldset disabled={noTeams}>
                                <SelectField label="Type" placeholder="Individual" options={[['Team', 'Team']]} value={pick(selectedType, 'Individual')} onChange={(v) => handleTypeChange((v || 'Individual') as ResultType)} />
                            </fieldset>
                            {isTeamView ? (
                                <SelectField label="View" placeholder="Standings" options={[['Detailed', 'Each rider']]} value={pick(teamView, 'Overall')} onChange={(v) => handleTeamViewChange((v || 'Overall') as 'Overall' | 'Detailed')} />
                            ) : (
                                <>
                                    {selectedCircuit !== 'Kids' && (
                                        <SelectField label="Gender" placeholder="All" options={[['Male', 'Men'], ['Female', 'Women']]} value={pick(selectedGender, 'All')} onChange={(v) => handleGenderChange((v || 'All') as GenderFilter)} />
                                    )}
                                    <SelectField label="Category" placeholder="All" options={visibleCategories.map((c) => [c, c] as const)} value={pick(selectedCategory, 'All')} onChange={(v) => { setSelectedCategory(v || 'All'); setCurrentPage(1); }} />
                                </>
                            )}
                            <TagButton variant="outline" onClick={handleReset}>Reset</TagButton>
                        </div>

                        <div ref={list} className="p27-list">
                            {activeList.length === 0 ? (
                                <p className="p27-none">No results found. Try another name or filter.</p>
                            ) : (
                                <>
                                    {showTeamStandings && <TeamStandingsTable rows={pageSlice as TeamStanding[]} />}
                                    {showTeamRoster && <TeamRosterTable rows={pageSlice as TeamRosterRider[]} />}
                                    {!isTeamView && <IndividualTable rows={pageSlice as RiderResult[]} />}
                                    <Pager page={currentPage} pages={totalPages} shown={Math.min(currentPage * itemsPerPage, activeList.length)} total={activeList.length} noun="results" onPage={goToPage} />
                                </>
                            )}
                        </div>
                    </div>
                </Section>
                <PastLinks current="/results" />
            </div>
        </>
    );
};

export default ResultsPage;
