
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/TeamManagement.css";

const API = "http://localhost:5002/api";

interface Team {
    id: number;
    team_name: string;
    description: string | null;
    creator_name: string;
    member_count: number;
}

interface Employee {
    id: number;
    name: string;
    email: string;
    role: string;
}

interface TeamMember {
    id: number;
    name: string;
    email: string;
    role: string;
}

function TeamManagement() {
    const navigate = useNavigate();

    const userId = Number(localStorage.getItem("userId"));
    const userRole = localStorage.getItem("userRole");

    const [teams, setTeams] = useState<Team[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [members, setMembers] = useState<TeamMember[]>([]);

    const [teamName, setTeamName] = useState("");
    const [description, setDescription] = useState("");
    const [selectedTeam, setSelectedTeam] = useState<number | null>(null);
    const [selectedEmployee, setSelectedEmployee] = useState("");

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    useEffect(() => {
        fetchTeams();
        fetchEmployees();
    }, []);

    // FETCH TEAMS
    async function fetchTeams() {
        try {
            const response = await fetch(`${API}/teams`);
            const data = await response.json();

            if (response.ok) {
                setTeams(Array.isArray(data) ? data : data.teams || []);
            } else {
                setMessage(data.message || "Unable to load teams");
            }
        } catch {
            setMessage("Unable to connect to server");
        }
    }

    // FETCH EMPLOYEES
    async function fetchEmployees() {
        try {
            const response = await fetch(`${API}/employees`);
            const data = await response.json();

            if (response.ok) {
                setEmployees(
                    Array.isArray(data) ? data : data.employees || []
                );
            } else {
                setMessage(data.message || "Unable to load employees");
            }
        } catch {
            setMessage("Unable to load employees");
        }
    }

    // FETCH TEAM MEMBERS
    async function fetchMembers(teamId: number) {
        try {
            const response = await fetch(`${API}/teams/${teamId}/members`);
            const data = await response.json();

            if (response.ok) {
                setMembers(
                    Array.isArray(data) ? data : data.members || []
                );
            } else {
                setMembers([]);
                setMessage(data.message || "Unable to load team members");
            }
        } catch {
            setMessage("Unable to load team members");
        }
    }

    // CREATE TEAM
    async function handleCreateTeam(e: React.FormEvent) {
        e.preventDefault();

        if (!teamName.trim()) {
            setMessage("Please enter a team name");
            return;
        }

        setLoading(true);
        setMessage("");

        try {
            const response = await fetch(`${API}/teams`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    team_name: teamName.trim(),
                    description,
                    created_by: userId
                })
            });

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Unable to create team");
                return;
            }

            setMessage("Team created successfully!");
            setTeamName("");
            setDescription("");

            await fetchTeams();

        } catch {
            setMessage("Unable to connect to server");
        } finally {
            setLoading(false);
        }
    }

    // ADD TEAM MEMBER
    async function handleAddMember(e: React.FormEvent) {
        e.preventDefault();

        if (!selectedTeam || !selectedEmployee) {
            setMessage("Please select a team and employee");
            return;
        }

        setLoading(true);
        setMessage("");

        try {
            const response = await fetch(`${API}/teams/members`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    team_id: selectedTeam,
                    user_id: Number(selectedEmployee),
                    added_by: userId
                })
            });

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Unable to add member");
                return;
            }

            setMessage("Team member added successfully!");
            setSelectedEmployee("");

            await fetchMembers(selectedTeam);
            await fetchTeams();

        } catch {
            setMessage("Unable to connect to server");
        } finally {
            setLoading(false);
        }
    }

    // REMOVE TEAM MEMBER
    async function handleRemoveMember(memberId: number) {
        if (!selectedTeam) return;

        if (!window.confirm("Are you sure you want to remove this member?")) {
            return;
        }

        try {
            const response = await fetch(
                `${API}/teams/${selectedTeam}/members/${memberId}`,
                { method: "DELETE" }
            );

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Unable to remove member");
                return;
            }

            setMessage("Team member removed successfully!");

            await fetchMembers(selectedTeam);
            await fetchTeams();

        } catch {
            setMessage("Unable to connect to server");
        }
    }

    // SELECT TEAM
    function handleTeamSelection(teamId: number) {
        setSelectedTeam(teamId);
        setMembers([]);
        fetchMembers(teamId);
    }

    return (
        <div className="team-management-page">

            <div className="team-management-header">
                <div>
                    <h1>Team Management</h1>
                    <p>Create teams and manage team members</p>
                </div>

                <button onClick={() => navigate("/dashboard")}>
                    Back to Dashboard
                </button>
            </div>

            {message && (
                <div className="team-message">
                    {message}
                </div>
            )}

            <div className="team-management-grid">

                {(userRole === "ADMIN" || userRole === "MANAGER") && (
                    <div className="team-card">
                        <h2>Create New Team</h2>

                        <form onSubmit={handleCreateTeam}>
                            <label>Team Name</label>

                            <input
                                type="text"
                                placeholder="Enter team name"
                                value={teamName}
                                onChange={e => setTeamName(e.target.value)}
                                required
                            />

                            <label>Description</label>

                            <textarea
                                placeholder="Enter team description"
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                            />

                            <button type="submit" disabled={loading}>
                                {loading ? "Creating..." : "Create Team"}
                            </button>
                        </form>
                    </div>
                )}

                {(userRole === "ADMIN" || userRole === "MANAGER") && (
                    <div className="team-card">
                        <h2>Add Team Member</h2>

                        <form onSubmit={handleAddMember}>
                            <label>Select Team</label>

                            <select
                                value={selectedTeam || ""}
                                onChange={e => {
                                    const id = Number(e.target.value);

                                    if (id) {
                                        handleTeamSelection(id);
                                    } else {
                                        setSelectedTeam(null);
                                        setMembers([]);
                                    }
                                }}
                                required
                            >
                                <option value="">Choose a team</option>

                                {teams.map(team => (
                                    <option key={team.id} value={team.id}>
                                        {team.team_name}
                                    </option>
                                ))}
                            </select>

                            <label>Select Employee</label>

                            <select
                                value={selectedEmployee}
                                onChange={e => setSelectedEmployee(e.target.value)}
                                required
                            >
                                <option value="">Choose an employee</option>

                                {employees.map(employee => (
                                    <option key={employee.id} value={employee.id}>
                                        {employee.name} ({employee.role})
                                    </option>
                                ))}
                            </select>

                            {employees.length === 0 && (
                                <p>No employees found. Register an employee account first.</p>
                            )}

                            <button
                                type="submit"
                                disabled={loading || !selectedTeam || employees.length === 0}
                            >
                                {loading ? "Adding..." : "Add Member"}
                            </button>
                        </form>
                    </div>
                )}

            </div>

            <div className="team-card team-list-card">
                <h2>All Teams</h2>

                {teams.length === 0 ? (
                    <p>No teams created yet.</p>
                ) : (
                    <div className="team-list">
                        {teams.map(team => (
                            <div className="team-item" key={team.id}>
                                <div>
                                    <h3>{team.team_name}</h3>

                                    <p>{team.description || "No description"}</p>

                                    <small>
                                        Created by: {team.creator_name || "Unknown"}
                                    </small>

                                    <small>
                                        Members: {team.member_count}
                                    </small>
                                </div>

                                <button
                                    onClick={() => handleTeamSelection(team.id)}
                                >
                                    View Members
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {selectedTeam && (
                <div className="team-card team-list-card">
                    <h2>
                        Team Members - {
                            teams.find(team => team.id === selectedTeam)?.team_name
                        }
                    </h2>

                    {members.length === 0 ? (
                        <p>No members in this team yet.</p>
                    ) : (
                        <div className="team-list">
                            {members.map(member => (
                                <div className="team-item" key={member.id}>
                                    <div>
                                        <h3>{member.name}</h3>
                                        <p>{member.email}</p>
                                        <small>{member.role}</small>
                                    </div>

                                    {(userRole === "ADMIN" || userRole === "MANAGER") && (
                                        <button
                                            className="remove-member-button"
                                            onClick={() => handleRemoveMember(member.id)}
                                        >
                                            Remove
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

        </div>
    );
}

export default TeamManagement;
