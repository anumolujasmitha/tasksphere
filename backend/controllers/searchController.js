
const db = require("../config/db");

function globalSearch(req, res, searchTerm) {
    const search = String(searchTerm || "").trim();

    if (!search) {
        return res.writeHead(200, {
            "Content-Type": "application/json"
        }), res.end(JSON.stringify({
            projects: [],
            tasks: [],
            employees: [],
            teams: []
        }));
    }

    const keyword = `%${search}%`;

    const queries = [
        {
            name: "projects",
            sql: `
                SELECT
                    projects.id,
                    projects.name,
                    projects.description,
                    teams.team_name
                FROM projects
                LEFT JOIN teams ON projects.team_id = teams.id
                WHERE projects.name LIKE ?
                   OR projects.description LIKE ?
                   OR teams.team_name LIKE ?
                ORDER BY projects.id DESC
                LIMIT 10
            `
        },
        {
            name: "tasks",
            sql: `
                SELECT
                    tasks.id,
                    tasks.title,
                    tasks.description,
                    tasks.status,
                    tasks.priority,
                    projects.name AS project_name,
                    users.name AS assigned_employee
                FROM tasks
                LEFT JOIN projects ON tasks.project_id = projects.id
                LEFT JOIN users ON tasks.assigned_to = users.id
                WHERE tasks.title LIKE ?
                   OR tasks.description LIKE ?
                   OR projects.name LIKE ?
                   OR users.name LIKE ?
                ORDER BY tasks.id DESC
                LIMIT 10
            `
        },
        {
            name: "employees",
            sql: `
                SELECT
                    id,
                    name,
                    email,
                    role
                FROM users
                WHERE role = 'EMPLOYEE'
                  AND (name LIKE ? OR email LIKE ?)
                ORDER BY name ASC
                LIMIT 10
            `
        },
        {
            name: "teams",
            sql: `
                SELECT
                    id,
                    team_name,
                    description
                FROM teams
                WHERE team_name LIKE ?
                   OR description LIKE ?
                ORDER BY id DESC
                LIMIT 10
            `
        }
    ];

    const parameters = [
        [keyword, keyword, keyword],
        [keyword, keyword, keyword, keyword],
        [keyword, keyword],
        [keyword, keyword]
    ];

    const results = {
        projects: [],
        tasks: [],
        employees: [],
        teams: []
    };

    let completed = 0;
    let hasError = false;

    queries.forEach((item, index) => {
        db.query(item.sql, parameters[index], (err, rows) => {
            if (hasError) return;

            if (err) {
                hasError = true;

                console.error("Global search error:", err.message);

                return res.writeHead(500, {
                    "Content-Type": "application/json"
                }), res.end(JSON.stringify({
                    message: "Unable to search records"
                }));
            }

            results[item.name] = rows;
            completed++;

            if (completed === queries.length) {
                res.writeHead(200, {
                    "Content-Type": "application/json"
                });

                res.end(JSON.stringify({
                    message: "Search completed successfully",
                    results
                }));
            }
        });
    });
}

module.exports = {
    globalSearch
};
