
const db = require("../config/db");

// CREATE PROJECT
async function createProject(req, res, data) {
    const {
        name,
        description,
        start_date,
        end_date,
        team_id
    } = data;

    if (!name || !name.trim()) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Project name is required"
        }));
    }

    try {
        // Verify team exists when a team is selected
        if (team_id) {
            const [teams] = await db.promise().query(
                "SELECT id FROM teams WHERE id = ?",
                [Number(team_id)]
            );

            if (teams.length === 0) {
                res.writeHead(404, { "Content-Type": "application/json" });
                return res.end(JSON.stringify({
                    message: "Selected team not found"
                }));
            }
        }

        const [result] = await db.promise().query(
            `INSERT INTO projects
            (name, description, start_date, end_date, team_id)
            VALUES (?, ?, ?, ?, ?)`,
            [
                name.trim(),
                description || null,
                start_date || null,
                end_date || null,
                team_id ? Number(team_id) : null
            ]
        );

        res.writeHead(201, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Project created successfully",
            projectId: result.insertId
        }));

    } catch (error) {
        console.log("Project creation error:", error.message);
        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to create project"
        }));
    }
}

// GET ALL PROJECTS WITH TEAM DETAILS
async function getProjects(req, res) {
    try {
        const [projects] = await db.promise().query(
            `SELECT
                projects.*,
                teams.team_name
             FROM projects
             LEFT JOIN teams ON projects.team_id = teams.id
             ORDER BY projects.id DESC`
        );

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify(projects));

    } catch (error) {
        console.log("Fetch projects error:", error.message);
        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to fetch projects"
        }));
    }
}

// UPDATE PROJECT
async function updateProject(req, res, projectId, data) {
    const {
        name,
        description,
        start_date,
        end_date,
        status,
        team_id
    } = data;

    if (!Number.isInteger(projectId) || projectId <= 0) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Invalid project ID"
        }));
    }

    if (!name || !name.trim()) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Project name is required"
        }));
    }

    try {
        // Verify selected team exists
        if (team_id) {
            const [teams] = await db.promise().query(
                "SELECT id FROM teams WHERE id = ?",
                [Number(team_id)]
            );

            if (teams.length === 0) {
                res.writeHead(404, { "Content-Type": "application/json" });
                return res.end(JSON.stringify({
                    message: "Selected team not found"
                }));
            }
        }

        const [result] = await db.promise().query(
            `UPDATE projects
             SET name = ?,
                 description = ?,
                 start_date = ?,
                 end_date = ?,
                 status = ?,
                 team_id = ?
             WHERE id = ?`,
            [
                name.trim(),
                description || null,
                start_date || null,
                end_date || null,
                status || "PLANNED",
                team_id ? Number(team_id) : null,
                projectId
            ]
        );

        if (result.affectedRows === 0) {
            const [existing] = await db.promise().query(
                "SELECT id FROM projects WHERE id = ?",
                [projectId]
            );

            if (existing.length === 0) {
                res.writeHead(404, { "Content-Type": "application/json" });
                return res.end(JSON.stringify({
                    message: "Project not found"
                }));
            }
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Project updated successfully"
        }));

    } catch (error) {
        console.log("Update project error:", error.message);
        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to update project"
        }));
    }
}

// DELETE PROJECT
async function deleteProject(req, res, projectId) {
    try {
        const [result] = await db.promise().query(
            "DELETE FROM projects WHERE id = ?",
            [projectId]
        );

        if (result.affectedRows === 0) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Project not found"
            }));
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Project deleted successfully"
        }));

    } catch (error) {
        console.log("Delete project error:", error.message);
        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to delete project"
        }));
    }
}

module.exports = {
    createProject,
    getProjects,
    updateProject,
    deleteProject
};
