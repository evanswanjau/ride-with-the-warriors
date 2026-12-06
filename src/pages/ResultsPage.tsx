import { useState, useMemo } from 'react';
import { AiOutlineSearch } from 'react-icons/ai';
import '../styles/results.css';
import '../styles/pages.css';
import { getCategoryGender, getCircuitFromCategory, parseResults, type CircuitFilter, type GenderFilter, type ResultType, type RiderResult, type TeamRosterRider, type TeamStanding } from './results/data';
import { IndividualTable, TeamRosterTable, TeamStandingsTable } from './results/ResultsTables';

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

    return (
        <div className="page">
            <div className="page-inner">
                {/* Header */}
                <div className="page-section">
                    <div className="page-label-row">
                        <div className="page-label-line" />
                        <span className="page-eyebrow">Race Results</span>
                    </div>
                    <h1 className="page-display page-title">Event <span className="page-accent">Results.</span></h1>
                    <p className="page-subtitle">
                        Search and view rider and team results from the 2026 edition
                    </p>
                </div>

                {/* Search Section */}
                <div className="page-section">
                    <div className="search-section">
                        <div className="search-form">
                            <div className="search-input-wrapper">
                                <AiOutlineSearch className="search-icon" />
                                <input
                                    type="text"
                                    placeholder={isTeamView ? 'Search by team or rider name...' : 'Search by name or bib number...'}
                                    value={searchQuery}
                                    onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                                    className="search-input clip-md"
                                />
                            </div>

                            <div className="filters-right">
                                <div className="filter-group">
                                    <span className="filter-label">Circuit</span>
                                    <select
                                        value={selectedCircuit}
                                        onChange={(e) => handleCircuitChange(e.target.value as CircuitFilter)}
                                        className="filter-select clip-sm"
                                    >
                                        <option value="All">All Circuits</option>
                                        <option value="Blitz">Blitz</option>
                                        <option value="Recon">Recon</option>
                                        <option value="Corporate">Corporate</option>
                                        <option value="Kids">Kids</option>
                                    </select>
                                </div>

                                <div className="filter-group">
                                    <span className="filter-label">Type</span>
                                    <select
                                        value={selectedType}
                                        onChange={(e) => handleTypeChange(e.target.value as ResultType)}
                                        className="filter-select clip-sm"
                                        disabled={selectedCircuit === 'Corporate' || selectedCircuit === 'Kids' || (selectedCircuit === 'All' && circuitsWithTeams.size === 0)}
                                    >
                                        <option value="Individual">Individual</option>
                                        <option value="Team">Team</option>
                                    </select>
                                </div>

                                {!isTeamView && (
                                    <>
                                        {selectedCircuit !== 'Kids' && (
                                        <div className="filter-group">
                                            <span className="filter-label">Gender</span>
                                            <select
                                                value={selectedGender}
                                                onChange={(e) => handleGenderChange(e.target.value as GenderFilter)}
                                                className="filter-select clip-sm"
                                            >
                                                <option value="All">All</option>
                                                <option value="Male">Men</option>
                                                <option value="Female">Women</option>
                                            </select>
                                        </div>
                                        )}

                                        <div className="filter-group">
                                            <span className="filter-label">Category</span>
                                            <select
                                                value={selectedCategory}
                                                onChange={(e) => { setSelectedCategory(e.target.value); setCurrentPage(1); }}
                                                className="filter-select clip-sm"
                                            >
                                                <option value="All">All Categories</option>
                                                {visibleCategories.map((category) => (
                                                    <option key={category} value={category}>
                                                        {category}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </>
                                )}

                                {isTeamView && (
                                    <div className="filter-group">
                                        <span className="filter-label">View</span>
                                        <select
                                            value={teamView}
                                            onChange={(e) => handleTeamViewChange(e.target.value as 'Overall' | 'Detailed')}
                                            className="filter-select clip-sm"
                                        >
                                            <option value="Overall">Overall Standings</option>
                                            <option value="Detailed">Detailed Summary</option>
                                        </select>
                                    </div>
                                )}

                                <button
                                    onClick={handleReset}
                                    className="search-button search-button-reset clip-md"
                                >
                                    Reset
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Results Table */}
                <div className="page-section">
                    <div className="results-table-section clip-md">
                        {activeList.length === 0 ? (
                            <div className="no-results">
                                <p>No results found matching your search criteria.</p>
                            </div>
                        ) : (
                            <>
                                <div className="table-wrapper">
                                    {showTeamStandings && <TeamStandingsTable rows={pageSlice as TeamStanding[]} />}
                                    {showTeamRoster && <TeamRosterTable rows={pageSlice as TeamRosterRider[]} />}
                                    {!isTeamView && <IndividualTable rows={pageSlice as RiderResult[]} />}
                                </div>

                                {/* Footer: results count (left) + pagination (right) */}
                                <div className="table-footer">
                                    <div className="results-count">
                                        Showing {Math.min(currentPage * itemsPerPage, activeList.length)} of {activeList.length} results
                                    </div>

                                    {activeList.length > itemsPerPage && (
                                        <div className="pagination">
                                            <button
                                                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                                disabled={currentPage === 1}
                                                className="pagination-button clip-sm"
                                            >
                                                Previous
                                            </button>
                                            <div className="pagination-info">
                                                Page {currentPage} of {totalPages}
                                            </div>
                                            <button
                                                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                                disabled={currentPage === totalPages}
                                                className="pagination-button clip-sm"
                                            >
                                                Next
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ResultsPage;