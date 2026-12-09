
const db = require("../config/db");

// ADD TASK ACTIVITY LOG
async function addTaskActivityLog(userId, taskId, action, description) {
    try {
        await db.promise().query(
            `INSERT INTO task_activity_logs
            (task_id, user_id, action, description)
            VALUES (?, ?, ?, ?)`,
            [
                taskId ? Number(taskId) : null,
                userId ? Number(userId) : null,
                action,
                description
            ]
        );

        return true;

    } catch (error) {
        console.log("Task activity log error:", error.message);
        return false;
    }
}

// GET ALL TASK ACTIVITY LOGS
async function getTaskActivityLogs(req, res, adminId) {
    try {
        // VERIFY ADMIN
        const [admins] = await db.promise().query(
            "SELECT id FROM users WHERE id = ? AND role = 'ADMIN' AND is_active = 1",
            [Number(adminId)]
        );

        if (admins.length === 0) {
            res.writeHead(403, {
                "Content-Type": "application/json"
            });

            return res.end(JSON.stringify({
                message: "Admin access denied"
            }));
        }

        // FETCH ACTIVITY HISTORY
        const [logs] = await db.promise().query(
            `SELECT
                task_activity_logs.id,
                task_activity_logs.task_id,
                task_activity_logs.action,
                task_activity_logs.description,
                task_activity_logs.created_at,
                users.name AS user_name
             FROM task_activity_logs
             LEFT JOIN users
                ON task_activity_logs.user_id = users.id
             ORDER BY task_activity_logs.created_at DESC`
        );

        res.writeHead(200, {
            "Content-Type": "application/json"
        });

        return res.end(JSON.stringify({
            message: "Task activity logs fetched successfully",
            logs
        }));

    } catch (error) {
        console.log("Fetch task activity logs error:", error.message);

        res.writeHead(500, {
            "Content-Type": "application/json"
        });

        return res.end(JSON.stringify({
            message: "Unable to fetch task activity logs"
        }));
    }
}

module.exports = {
    addTaskActivityLog,
    getTaskActivityLogs
};
