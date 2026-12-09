
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/GlobalSearch.css";

interface Project {
    id: number;
    name: string;
    description: string;
    team_name: string | null;
}

interface Task {
    id: number;
    title: string;
    description: string;
    status: string;
    priority: string;
    project_name: string | null;
    assigned_employee: string | null;
}

interface Employee {
    id: number;
    name: string;
    email: string;
    role: string;
}

interface Team {
    id: number;
    team_name: string;
    description: string;
}

interface SearchResults {
    projects: Project[];
    tasks: Task[];
    employees: Employee[];
    teams: Team[];
}

function GlobalSearch() {
    const navigate = useNavigate();

    const [searchTerm, setSearchTerm] = useState("");
    const [results, setResults] = useState<SearchResults>({
        projects: [],
        tasks: [],
        employees: [],
        teams: []
    });

    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);
    const [error, setError] = useState("");

    async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const keyword = searchTerm.trim();

        if (!keyword) {
            setError("Please enter something to search.");
            setResults({
                projects: [],
                tasks: [],
                employees: [],
                teams: []
            });
            setSearched(false);
            return;
        }

        try {
            setLoading(true);
            setError("");
            setSearched(true);

            const response = await fetch(
                `http://localhost:5002/api/search?q=${encodeURIComponent(keyword)}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Search failed.");
            }

            setResults(data.results || {
                projects: [],
                tasks: [],
                employees: [],
                teams: []
            });

        } catch (err) {
            console.error("Global search error:", err);
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to search records."
            );
        } finally {
            setLoading(false);
        }
    }

    const totalResults =
        results.projects.length +
        results.tasks.length +
        results.employees.length +
        results.teams.length;

    return (
        <div className="global-search-page">

            <header className="global-search-header">
                <div>
                    <h1>Global Search</h1>
                    <p>Search projects, tasks, employees and teams.</p>
                </div>

                <button onClick={() => navigate("/dashboard")}>
                    Back to Dashboard
                </button>
            </header>

            <main className="global-search-content">

                <form
                    className="global-search-form"
                    onSubmit={handleSearch}
                >
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder="Search projects, tasks, employees or teams..."
                    />

                    <button type="submit" disabled={loading}>
                        {loading ? "Searching..." : "Search"}
                    </button>
                </form>

                {error && (
                    <p className="global-search-error">
                        {error}
                    </p>
                )}

                {loading && (
                    <p className="global-search-loading">
                        Searching records...
                    </p>
                )}

                {searched && !loading && !error && (
                    <div className="global-search-summary">
                        <h2>Search Results</h2>
                        <p>
                            Found {totalResults} matching records for
                            "{searchTerm.trim()}".
                        </p>
                    </div>
                )}

                {/* PROJECT RESULTS */}
                {results.projects.length > 0 && (
                    <section className="search-result-section">
                        <h2>Projects ({results.projects.length})</h2>

                        <div className="search-result-grid">
                            {results.projects.map(project => (
                                <div className="search-result-card" key={project.id}>
                                    <h3>{project.name}</h3>
                                    <p>{project.description || "No description"}</p>
                                    <p>
                                        <strong>Team:</strong>{" "}
                                        {project.team_name || "No team assigned"}
                                    </p>

                                    <button onClick={() => navigate("/projects")}>
                                        View Projects
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* TASK RESULTS */}
                {results.tasks.length > 0 && (
                    <section className="search-result-section">
                        <h2>Tasks ({results.tasks.length})</h2>

                        <div className="search-result-grid">
                            {results.tasks.map(task => (
                                <div className="search-result-card" key={task.id}>
                                    <h3>{task.title}</h3>
                                    <p>{task.description || "No description"}</p>
                                    <p>
                                        <strong>Status:</strong> {task.status}
                                    </p>
                                    <p>
                                        <strong>Priority:</strong> {task.priority}
                                    </p>
                                    <p>
                                        <strong>Project:</strong>{" "}
                                        {task.project_name || "No project"}
                                    </p>
                                    <p>
                                        <strong>Assigned to:</strong>{" "}
                                        {task.assigned_employee || "Not assigned"}
                                    </p>

                                    <button onClick={() => navigate("/tasks")}>
                                        View Tasks
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* EMPLOYEE RESULTS */}
                {results.employees.length > 0 && (
                    <section className="search-result-section">
                        <h2>Employees ({results.employees.length})</h2>

                        <div className="search-result-grid">
                            {results.employees.map(employee => (
                                <div className="search-result-card" key={employee.id}>
                                    <h3>{employee.name}</h3>
                                    <p>{employee.email}</p>
                                    <p>
                                        <strong>Role:</strong> {employee.role}
                                    </p>

                                    <button onClick={() => navigate("/employee-performance")}>
                                        View Employee Performance
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* TEAM RESULTS */}
                {results.teams.length > 0 && (
                    <section className="search-result-section">
                        <h2>Teams ({results.teams.length})</h2>

                        <div className="search-result-grid">
                            {results.teams.map(team => (
                                <div className="search-result-card" key={team.id}>
                                    <h3>{team.team_name}</h3>
                                    <p>{team.description || "No description"}</p>

                                    <button onClick={() => navigate("/team-management")}>
                                        View Teams
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* NO RESULTS */}
                {searched && !loading && !error && totalResults === 0 && (
                    <div className="global-search-empty">
                        <h2>No Results Found</h2>
                        <p>Try another keyword.</p>
                    </div>
                )}

            </main>
        </div>
    );
}

export default GlobalSearch;
