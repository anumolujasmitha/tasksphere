
const db = require("../config/db");

// CREATE TEAM
async function createTeam(req, res, data) {
    try {
        const { team_name, description, created_by } = data;

        if (!team_name || !created_by) {
            res.writeHead(400, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Team name and creator are required"
            }));
        }

        const [users] = await db.promise().query(
            "SELECT id FROM users WHERE id = ? AND role IN ('ADMIN', 'MANAGER') AND is_active = 1",
            [Number(created_by)]
        );

        if (users.length === 0) {
            res.writeHead(403, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Only active admins and managers can create teams"
            }));
        }

        const [result] = await db.promise().query(
            "INSERT INTO teams (team_name, description, created_by) VALUES (?, ?, ?)",
            [team_name.trim(), description || null, Number(created_by)]
        );

        res.writeHead(201, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Team created successfully",
            teamId: result.insertId
        }));

    } catch (error) {
        console.log("Create team error:", error.message);
        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to create team"
        }));
    }
}

// GET ALL TEAMS
async function getTeams(req, res) {
    try {
        const [teams] = await db.promise().query(
            `SELECT teams.id, teams.team_name, teams.description,
                    teams.created_by, teams.created_at,
                    users.name AS creator_name,
                    (SELECT COUNT(*) FROM team_members
                     WHERE team_members.team_id = teams.id) AS member_count
             FROM teams
             LEFT JOIN users ON teams.created_by = users.id
             ORDER BY teams.created_at DESC`
        );

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Teams fetched successfully",
            teams
        }));

    } catch (error) {
        console.log("Get teams error:", error.message);
        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to fetch teams"
        }));
    }
}

// ADD TEAM MEMBER
async function addTeamMember(req, res, data) {
    try {
        const { team_id, user_id, added_by } = data;

        if (!team_id || !user_id || !added_by) {
            res.writeHead(400, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Team, employee and admin/manager IDs are required"
            }));
        }

        const [managers] = await db.promise().query(
            "SELECT id FROM users WHERE id = ? AND role IN ('ADMIN', 'MANAGER') AND is_active = 1",
            [Number(added_by)]
        );

        if (managers.length === 0) {
            res.writeHead(403, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Only active admins and managers can add members"
            }));
        }

        const [teams] = await db.promise().query(
            "SELECT id FROM teams WHERE id = ?",
            [Number(team_id)]
        );

        if (teams.length === 0) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Team not found"
            }));
        }

        const [employees] = await db.promise().query(
            "SELECT id FROM users WHERE id = ? AND is_active = 1",
            [Number(user_id)]
        );

        if (employees.length === 0) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Active user not found"
            }));
        }

        const [existing] = await db.promise().query(
            "SELECT id FROM team_members WHERE team_id = ? AND user_id = ?",
            [Number(team_id), Number(user_id)]
        );

        if (existing.length > 0) {
            res.writeHead(409, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "User is already in this team"
            }));
        }

        await db.promise().query(
            "INSERT INTO team_members (team_id, user_id) VALUES (?, ?)",
            [Number(team_id), Number(user_id)]
        );

        res.writeHead(201, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Team member added successfully"
        }));

    } catch (error) {
        console.log("Add team member error:", error.message);
        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to add team member"
        }));
    }
}

// GET TEAM MEMBERS
async function getTeamMembers(req, res, teamId) {
    try {
        const [members] = await db.promise().query(
            `SELECT users.id, users.name, users.email, users.role,
                    team_members.joined_at
             FROM team_members
             INNER JOIN users ON team_members.user_id = users.id
             WHERE team_members.team_id = ?
             ORDER BY users.name`,
            [Number(teamId)]
        );

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Team members fetched successfully",
            members
        }));

    } catch (error) {
        console.log("Get team members error:", error.message);
        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to fetch team members"
        }));
    }
}

// REMOVE TEAM MEMBER
async function removeTeamMember(req, res, teamId, userId) {
    try {
        const [result] = await db.promise().query(
            "DELETE FROM team_members WHERE team_id = ? AND user_id = ?",
            [Number(teamId), Number(userId)]
        );

        if (result.affectedRows === 0) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Team member not found"
            }));
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Team member removed successfully"
        }));

    } catch (error) {
        console.log("Remove team member error:", error.message);
        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to remove team member"
        }));
    }
}

// GET TEAM PERFORMANCE
async function getTeamPerformance(req, res) {
    try {
        const [performance] = await db.promise().query(
            `SELECT
                teams.id AS team_id,
                teams.team_name,
                COUNT(DISTINCT projects.id) AS total_projects,
                COUNT(tasks.id) AS total_tasks,

                COALESCE(SUM(
                    CASE WHEN tasks.status = 'DONE' THEN 1 ELSE 0 END
                ), 0) AS completed_tasks,

                COALESCE(SUM(
                    CASE WHEN tasks.id IS NOT NULL
                    AND tasks.status != 'DONE' THEN 1 ELSE 0 END
                ), 0) AS pending_tasks,

                COALESCE(SUM(
                    CASE WHEN tasks.status = 'TODO' THEN 1 ELSE 0 END
                ), 0) AS todo_tasks,

                COALESCE(SUM(
                    CASE WHEN tasks.status = 'IN_PROGRESS' THEN 1 ELSE 0 END
                ), 0) AS in_progress_tasks,

                CASE
                    WHEN COUNT(tasks.id) = 0 THEN 0
                    ELSE ROUND(
                        SUM(
                            CASE WHEN tasks.status = 'DONE' THEN 1 ELSE 0 END
                        ) * 100.0 / COUNT(tasks.id),
                        2
                    )
                END AS completion_percentage

             FROM teams
             LEFT JOIN projects ON projects.team_id = teams.id
             LEFT JOIN tasks ON tasks.project_id = projects.id
             GROUP BY teams.id, teams.team_name
             ORDER BY completion_percentage DESC, teams.team_name`
        );

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Team performance fetched successfully",
            performance
        }));

    } catch (error) {
        console.log("Get team performance error:", error.message);
        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to fetch team performance"
        }));
    }
}

module.exports = {
    createTeam,
    getTeams,
    addTeamMember,
    getTeamMembers,
    removeTeamMember,
    getTeamPerformance
};
