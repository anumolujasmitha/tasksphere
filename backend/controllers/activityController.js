
const db = require("../config/db");

// ADD ACTIVITY LOG
async function addActivityLog(adminId, action, targetUserId, description) {
    try {
        await db.promise().query(
            `INSERT INTO activity_logs
             (admin_id, action, target_user_id, description)
             VALUES (?, ?, ?, ?)`,
            [
                Number(adminId),
                action,
                targetUserId ? Number(targetUserId) : null,
                description
            ]
        );

        return true;

    } catch (error) {
        console.log("Activity log error:", error.message);
        return false;
    }
}

// GET ALL ACTIVITY LOGS
async function getActivityLogs(req, res, adminId) {
    try {
        // VERIFY ADMIN
        const [admins] = await db.promise().query(
            "SELECT id FROM users WHERE id = ? AND role = 'ADMIN' AND is_active = 1",
            [Number(adminId)]
        );

        if (admins.length === 0) {
            res.writeHead(403, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Admin access denied"
            }));
        }

        const [logs] = await db.promise().query(
            `SELECT
                activity_logs.id,
                activity_logs.action,
                activity_logs.description,
                activity_logs.created_at,
                admin.name AS admin_name,
                target.name AS target_user_name
             FROM activity_logs
             INNER JOIN users AS admin
                ON activity_logs.admin_id = admin.id
             LEFT JOIN users AS target
                ON activity_logs.target_user_id = target.id
             ORDER BY activity_logs.created_at DESC`
        );

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Activity logs fetched successfully",
            logs
        }));

    } catch (error) {
        console.log("Fetch activity logs error:", error.message);

        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to fetch activity logs"
        }));
    }
}

module.exports = {
    addActivityLog,
    getActivityLogs
};
