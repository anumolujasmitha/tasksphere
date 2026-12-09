
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/TeamPerformance.css";

const API = "http://localhost:5002/api";

interface TeamPerformanceData {
    team_id: number;
    team_name: string;
    total_projects: number;
    total_tasks: number;
    completed_tasks: number;
    pending_tasks: number;
    todo_tasks: number;
    in_progress_tasks: number;
    completion_percentage: number;
}

function TeamPerformance() {
    const navigate = useNavigate();

    const [teams, setTeams] = useState<TeamPerformanceData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        fetchTeamPerformance();
    }, []);

    const fetchTeamPerformance = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(`${API}/team-performance`);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to fetch team performance");
            }

            setTeams(
                (data.performance || []).map((team: TeamPerformanceData) => ({
                    ...team,
                    total_projects: Number(team.total_projects),
                    total_tasks: Number(team.total_tasks),
                    completed_tasks: Number(team.completed_tasks),
                    pending_tasks: Number(team.pending_tasks),
                    todo_tasks: Number(team.todo_tasks),
                    in_progress_tasks: Number(team.in_progress_tasks),
                    completion_percentage: Number(team.completion_percentage)
                }))
            );

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong"
            );
        } finally {
            setLoading(false);
        }
    };

    const totalTeams = teams.length;

    const totalProjects = teams.reduce(
        (sum, team) => sum + team.total_projects,
        0
    );

    const totalTasks = teams.reduce(
        (sum, team) => sum + team.total_tasks,
        0
    );

    const completedTasks = teams.reduce(
        (sum, team) => sum + team.completed_tasks,
        0
    );

    const pendingTasks = teams.reduce(
        (sum, team) => sum + team.pending_tasks,
        0
    );

    const overallProgress =
        totalTasks === 0
            ? 0
            : Math.round((completedTasks / totalTasks) * 100);

    return (
        <div className="team-performance-page">

            <div className="performance-header">
                <div>
                    <h1>Team Performance Analytics</h1>
                    <p>Monitor team productivity and task completion.</p>
                </div>

                <div className="performance-actions">
                    <button
                        className="performance-refresh"
                        onClick={fetchTeamPerformance}
                    >
                        Refresh
                    </button>

                    <button
                        className="performance-back"
                        onClick={() => navigate("/dashboard")}
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="performance-message">
                    Loading team performance...
                </div>
            ) : error ? (
                <div className="performance-error">
                    {error}
                    <button onClick={fetchTeamPerformance}>
                        Try Again
                    </button>
                </div>
            ) : (
                <>
                    {/* SUMMARY CARDS */}

                    <div className="performance-summary">

                        <div className="performance-stat">
                            <h3>Total Teams</h3>
                            <h2>{totalTeams}</h2>
                        </div>

                        <div className="performance-stat">
                            <h3>Total Projects</h3>
                            <h2>{totalProjects}</h2>
                        </div>

                        <div className="performance-stat">
                            <h3>Total Tasks</h3>
                            <h2>{totalTasks}</h2>
                        </div>

                        <div className="performance-stat">
                            <h3>Completed Tasks</h3>
                            <h2>{completedTasks}</h2>
                        </div>

                        <div className="performance-stat">
                            <h3>Pending Tasks</h3>
                            <h2>{pendingTasks}</h2>
                        </div>

                        <div className="performance-stat">
                            <h3>Overall Progress</h3>
                            <h2>{overallProgress}%</h2>
                        </div>

                    </div>

                    {/* OVERALL PROGRESS */}

                    <div className="overall-performance">
                        <h2>Overall Team Progress</h2>

                        <div className="overall-progress-info">
                            <span>
                                {completedTasks} of {totalTasks} tasks completed
                            </span>
                            <strong>{overallProgress}%</strong>
                        </div>

                        <div className="performance-progress-track">
                            <div
                                className="performance-progress-fill"
                                style={{ width: `${overallProgress}%` }}
                            />
                        </div>
                    </div>

                    {/* TEAM DETAILS */}

                    <div className="team-performance-section">
                        <h2>Team-wise Performance</h2>

                        {teams.length === 0 ? (
                            <p className="no-performance">
                                No teams available. Create a team to view performance.
                            </p>
                        ) : (
                            <div className="team-performance-grid">

                                {teams.map(team => (
                                    <div
                                        className="team-performance-card"
                                        key={team.team_id}
                                    >
                                        <div className="team-performance-title">
                                            <h3>{team.team_name}</h3>
                                            <span>
                                                {team.completion_percentage}%
                                            </span>
                                        </div>

                                        <p className="team-project-count">
                                            {team.total_projects} Projects
                                        </p>

                                        <div className="team-progress-track">
                                            <div
                                                className="team-progress-fill"
                                                style={{
                                                    width: `${Math.min(
                                                        100,
                                                        Math.max(0, team.completion_percentage)
                                                    )}%`
                                                }}
                                            />
                                        </div>

                                        <div className="team-task-stats">
                                            <div>
                                                <span>Total Tasks</span>
                                                <strong>{team.total_tasks}</strong>
                                            </div>

                                            <div>
                                                <span>Completed</span>
                                                <strong>{team.completed_tasks}</strong>
                                            </div>

                                            <div>
                                                <span>Pending</span>
                                                <strong>{team.pending_tasks}</strong>
                                            </div>

                                            <div>
                                                <span>To Do</span>
                                                <strong>{team.todo_tasks}</strong>
                                            </div>

                                            <div>
                                                <span>In Progress</span>
                                                <strong>{team.in_progress_tasks}</strong>
                                            </div>
                                        </div>

                                        {team.total_tasks === 0 && (
                                            <p className="team-no-tasks">
                                                No tasks assigned to this team yet.
                                            </p>
                                        )}
                                    </div>
                                ))}

                            </div>
                        )}
                    </div>
                </>
            )}

        </div>
    );
}

export default TeamPerformance;
