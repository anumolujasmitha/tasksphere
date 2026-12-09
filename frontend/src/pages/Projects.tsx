
import { useEffect, useState, type FormEvent } from "react";
import "../styles/Projects.css";

interface Team {
    id: number;
    team_name: string;
}

interface Project {
    id: number;
    name: string;
    description: string;
    start_date: string | null;
    end_date: string | null;
    status: string;
    team_id: number | null;
    team_name: string | null;
}

interface ProjectProgress {
    project_id: number;
    project_name: string;
    total_tasks: number;
    completed_tasks: number;
    pending_tasks: number;
    completion_percentage: number;
}

function Projects() {
    const API = "http://localhost:5002/api/projects";
    const TEAM_API = "http://localhost:5002/api/teams";
    const PROGRESS_API = "http://localhost:5002/api/project-progress";

    const PROJECTS_PER_PAGE = 5;

    const [projects, setProjects] = useState<Project[]>([]);
    const [teams, setTeams] = useState<Team[]>([]);
    const [progressData, setProgressData] = useState<ProjectProgress[]>([]);

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [status, setStatus] = useState("PLANNED");
    const [selectedTeam, setSelectedTeam] = useState("");

    const [filterTeam, setFilterTeam] = useState("ALL");
    const [searchTerm, setSearchTerm] = useState("");
    const [sortOrder, setSortOrder] = useState("NEWEST");

    const [currentPage, setCurrentPage] = useState(1);

    const [editId, setEditId] = useState<number | null>(null);
    const [message, setMessage] = useState("");

    // FETCH PROJECTS
    const fetchProjects = async () => {
        try {
            const response = await fetch(API);

            if (!response.ok) {
                throw new Error("Unable to fetch projects");
            }

            const data = await response.json();
            setProjects(data);

        } catch (error) {
            console.error("Fetch projects error:", error);
            setMessage("Unable to load projects. Check backend.");
        }
    };

    // FETCH TEAMS
    const fetchTeams = async () => {
        try {
            const response = await fetch(TEAM_API);

            if (!response.ok) {
                throw new Error("Unable to fetch teams");
            }

            const data = await response.json();

            setTeams(
                Array.isArray(data) ? data : data.teams || []
            );

        } catch (error) {
            console.error("Fetch teams error:", error);
            setMessage("Unable to load teams.");
        }
    };

    // FETCH PROJECT PROGRESS
    const fetchProjectProgress = async () => {
        try {
            const response = await fetch(PROGRESS_API);

            if (!response.ok) {
                throw new Error("Unable to fetch project progress");
            }

            const data = await response.json();
            setProgressData(data);

        } catch (error) {
            console.error("Project progress error:", error);
            setMessage("Unable to load project progress.");
        }
    };

    useEffect(() => {
        fetchProjects();
        fetchTeams();
        fetchProjectProgress();
    }, []);

    // FILTER AND SEARCH PROJECTS
    const filteredProjects = projects.filter(project => {
        const matchesTeam =
            filterTeam === "ALL" ||
            (filterTeam === "NONE" && project.team_id === null) ||
            project.team_id === Number(filterTeam);

        const search = searchTerm.toLowerCase().trim();

        const matchesSearch =
            project.name.toLowerCase().includes(search) ||
            (project.description || "").toLowerCase().includes(search) ||
            (project.team_name || "").toLowerCase().includes(search);

        return matchesTeam && matchesSearch;
    });

    // SORT PROJECTS
    const sortedProjects = [...filteredProjects].sort((a, b) => {
        switch (sortOrder) {
            case "OLDEST":
                return a.id - b.id;

            case "NAME_ASC":
                return a.name.localeCompare(b.name);

            case "NAME_DESC":
                return b.name.localeCompare(a.name);

            case "NEWEST":
            default:
                return b.id - a.id;
        }
    });

    // PAGINATION
    const totalPages = Math.ceil(
        sortedProjects.length / PROJECTS_PER_PAGE
    );

    const startIndex = (currentPage - 1) * PROJECTS_PER_PAGE;

    const paginatedProjects = sortedProjects.slice(
        startIndex,
        startIndex + PROJECTS_PER_PAGE
    );

    // KEEP CURRENT PAGE VALID AFTER DELETION OR FILTERING
    useEffect(() => {
        if (currentPage > Math.max(1, totalPages)) {
            setCurrentPage(Math.max(1, totalPages));
        }
    }, [currentPage, totalPages]);

    // CREATE OR UPDATE PROJECT
    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!name.trim()) {
            setMessage("Please enter project name.");
            return;
        }

        const projectData = {
            name: name.trim(),
            description,
            start_date: startDate || null,
            end_date: endDate || null,
            status,
            team_id: selectedTeam ? Number(selectedTeam) : null
        };

        try {
            const url = editId ? `${API}/${editId}` : API;
            const method = editId ? "PUT" : "POST";

            const response = await fetch(url, {
                method,
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(projectData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Operation failed");
            }

            setMessage(
                editId
                    ? "Project updated successfully!"
                    : "Project created successfully!"
            );

            resetForm();
            setCurrentPage(1);

            await fetchProjects();
            await fetchProjectProgress();

        } catch (error) {
            console.error("Project error:", error);

            setMessage(
                error instanceof Error
                    ? error.message
                    : "Something went wrong"
            );
        }
    };

    // EDIT PROJECT
    const handleEdit = (project: Project) => {
        setEditId(project.id);
        setName(project.name);
        setDescription(project.description || "");
        setStartDate(project.start_date?.slice(0, 10) || "");
        setEndDate(project.end_date?.slice(0, 10) || "");
        setStatus(project.status);

        setSelectedTeam(
            project.team_id ? String(project.team_id) : ""
        );

        setMessage("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    // DELETE PROJECT
    const handleDelete = async (id: number) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this project?"
        );

        if (!confirmDelete) return;

        try {
            const response = await fetch(`${API}/${id}`, {
                method: "DELETE"
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to delete project");
            }

            setMessage("Project deleted successfully!");

            if (editId === id) {
                resetForm();
            }

            await fetchProjects();
            await fetchProjectProgress();

        } catch (error) {
            console.error("Delete error:", error);

            setMessage(
                error instanceof Error
                    ? error.message
                    : "Unable to delete project"
            );
        }
    };

    // RESET FORM
    const resetForm = () => {
        setName("");
        setDescription("");
        setStartDate("");
        setEndDate("");
        setStatus("PLANNED");
        setSelectedTeam("");
        setEditId(null);
    };

    // GET PROGRESS FOR A PROJECT
    const getProgress = (projectId: number) => {
        return progressData.find(
            item => Number(item.project_id) === projectId
        );
    };

    return (
        <div className="projects-page">

            <header className="projects-header">
                <h1>Project Management</h1>
                <p>Create projects and assign them to teams</p>
            </header>

            {/* PROJECT FORM */}
            <div className="project-form-container">

                <h2>
                    {editId ? "Update Project" : "Create New Project"}
                </h2>

                <form onSubmit={handleSubmit}>

                    <label>Project Name</label>

                    <input
                        type="text"
                        placeholder="Enter project name"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        required
                    />

                    <label>Description</label>

                    <textarea
                        placeholder="Enter project description"
                        value={description}
                        onChange={e => setDescription(e.target.value)}
                    />

                    <label>Start Date</label>

                    <input
                        type="date"
                        value={startDate}
                        onChange={e => setStartDate(e.target.value)}
                    />

                    <label>End Date</label>

                    <input
                        type="date"
                        value={endDate}
                        onChange={e => setEndDate(e.target.value)}
                    />

                    <label>Project Status</label>

                    <select
                        value={status}
                        onChange={e => setStatus(e.target.value)}
                    >
                        <option value="PLANNED">Planned</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="COMPLETED">Completed</option>
                    </select>

                    <label>Assign to Team</label>

                    <select
                        value={selectedTeam}
                        onChange={e => setSelectedTeam(e.target.value)}
                    >
                        <option value="">No Team Assigned</option>

                        {teams.map(team => (
                            <option key={team.id} value={team.id}>
                                {team.team_name}
                            </option>
                        ))}
                    </select>

                    <button type="submit">
                        {editId ? "Update Project" : "Create Project"}
                    </button>

                    {editId && (
                        <button
                            type="button"
                            className="cancel-btn"
                            onClick={resetForm}
                        >
                            Cancel
                        </button>
                    )}

                </form>

                {message && (
                    <p className="project-message">{message}</p>
                )}

            </div>

            {/* ALL PROJECTS */}
            <section className="all-projects">

                <h2>
                    All Projects ({sortedProjects.length})
                </h2>

                {/* PROJECT SEARCH */}
                <div className="project-search">

                    <label>Search Projects:</label>

                    <input
                        type="text"
                        placeholder="Search by project name, description or team..."
                        value={searchTerm}
                        onChange={e => {
                            setSearchTerm(e.target.value);
                            setCurrentPage(1);
                        }}
                    />

                </div>

                {/* TEAM FILTER */}
                <div className="project-filter">

                    <label>Filter Projects by Team:</label>

                    <select
                        value={filterTeam}
                        onChange={e => {
                            setFilterTeam(e.target.value);
                            setCurrentPage(1);
                        }}
                    >
                        <option value="ALL">All Projects</option>
                        <option value="NONE">No Team Assigned</option>

                        {teams.map(team => (
                            <option key={team.id} value={team.id}>
                                {team.team_name}
                            </option>
                        ))}
                    </select>

                </div>

                {/* PROJECT SORT */}
                <div className="project-sort">

                    <label>Sort Projects:</label>

                    <select
                        value={sortOrder}
                        onChange={e => {
                            setSortOrder(e.target.value);
                            setCurrentPage(1);
                        }}
                    >
                        <option value="NEWEST">Newest First</option>
                        <option value="OLDEST">Oldest First</option>
                        <option value="NAME_ASC">Name (A-Z)</option>
                        <option value="NAME_DESC">Name (Z-A)</option>
                    </select>

                </div>

                {sortedProjects.length === 0 ? (
                    <p>No projects found for this selection.</p>
                ) : (
                    <>
                        <div className="projects-list">

                            {paginatedProjects.map(project => {
                                const progress = getProgress(project.id);

                                const totalTasks = Number(progress?.total_tasks || 0);
                                const completedTasks = Number(progress?.completed_tasks || 0);
                                const pendingTasks = Number(progress?.pending_tasks || 0);
                                const percentage = Number(progress?.completion_percentage || 0);

                                return (
                                    <div
                                        className="project-card"
                                        key={project.id}
                                    >

                                        <h3>{project.name}</h3>

                                        <p>
                                            {project.description ||
                                                "No description available"}
                                        </p>

                                        <p>
                                            <strong>Team:</strong>{" "}
                                            {project.team_name || "No Team Assigned"}
                                        </p>

                                        <p>
                                            <strong>Start Date:</strong>{" "}
                                            {project.start_date?.slice(0, 10) || "Not set"}
                                        </p>

                                        <p>
                                            <strong>End Date:</strong>{" "}
                                            {project.end_date?.slice(0, 10) || "Not set"}
                                        </p>

                                        <p>
                                            <strong>Status:</strong>{" "}
                                            <span className={`project-status ${project.status.toLowerCase()}`}>
                                                {project.status.replace("_", " ")}
                                            </span>
                                        </p>

                                        {/* PROJECT PROGRESS */}
                                        <div className="project-progress">

                                            <h4>Project Progress</h4>

                                            <div className="progress-stats">
                                                <span>
                                                    Total Tasks: <strong>{totalTasks}</strong>
                                                </span>

                                                <span>
                                                    Completed: <strong>{completedTasks}</strong>
                                                </span>

                                                <span>
                                                    Pending: <strong>{pendingTasks}</strong>
                                                </span>
                                            </div>

                                            <div className="progress-bar-container">
                                                <div
                                                    className="progress-bar"
                                                    style={{
                                                        width: `${Math.min(100, Math.max(0, percentage))}%`
                                                    }}
                                                />
                                            </div>

                                            <p className="progress-percentage">
                                                {percentage.toFixed(2)}% Completed
                                            </p>

                                        </div>

                                        <div className="project-actions">

                                            <button
                                                type="button"
                                                onClick={() => handleEdit(project)}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                className="delete-btn"
                                                onClick={() => handleDelete(project.id)}
                                            >
                                                Delete
                                            </button>

                                        </div>

                                    </div>
                                );
                            })}

                        </div>

                        {/* PAGINATION CONTROLS */}
                        {totalPages > 1 && (
                            <div className="project-pagination">

                                <button
                                    type="button"
                                    onClick={() => setCurrentPage(prev => prev - 1)}
                                    disabled={currentPage === 1}
                                >
                                    Previous
                                </button>

                                {Array.from(
                                    { length: totalPages },
                                    (_, index) => index + 1
                                ).map(page => (
                                    <button
                                        type="button"
                                        key={page}
                                        className={
                                            currentPage === page
                                                ? "active-page"
                                                : ""
                                        }
                                        onClick={() => setCurrentPage(page)}
                                    >
                                        {page}
                                    </button>
                                ))}

                                <button
                                    type="button"
                                    onClick={() => setCurrentPage(prev => prev + 1)}
                                    disabled={currentPage === totalPages}
                                >
                                    Next
                                </button>

                            </div>
                        )}

                        <p className="project-page-info">
                            Showing {startIndex + 1} to{" "}
                            {Math.min(
                                startIndex + PROJECTS_PER_PAGE,
                                sortedProjects.length
                            )}{" "}
                            of {sortedProjects.length} projects
                        </p>
                    </>
                )}

            </section>

        </div>
    );
}

export default Projects;
