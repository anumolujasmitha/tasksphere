
const db = require("../config/db");
const { addActivityLog } = require("./activityController");

// CHECK ADMIN ACCESS
async function checkAdmin(adminId) {
    const [admins] = await db.promise().query(
        "SELECT id FROM users WHERE id = ? AND role = 'ADMIN'",
        [Number(adminId)]
    );

    return admins.length > 0;
}

// GET ALL USERS
async function getAllUsers(req, res, adminId) {
    try {
        const isAdmin = await checkAdmin(adminId);

        if (!isAdmin) {
            res.writeHead(403, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Access denied. Admin only."
            }));
        }

        const [users] = await db.promise().query(
            `SELECT id, name, email, role, is_active
             FROM users
             ORDER BY id DESC`
        );

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Users fetched successfully",
            users
        }));

    } catch (error) {
        console.log("Get users error:", error.message);

        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to fetch users"
        }));
    }
}

// UPDATE USER ROLE
async function updateUserRole(req, res, adminId, targetUserId, data) {
    const { role } = data;
    const allowedRoles = ["ADMIN", "MANAGER", "EMPLOYEE"];

    if (!allowedRoles.includes(role)) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Invalid user role"
        }));
    }

    try {
        const isAdmin = await checkAdmin(adminId);

        if (!isAdmin) {
            res.writeHead(403, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Access denied. Admin only."
            }));
        }

        const [users] = await db.promise().query(
            "SELECT id, role FROM users WHERE id = ?",
            [Number(targetUserId)]
        );

        if (users.length === 0) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "User not found"
            }));
        }

        const oldRole = users[0].role;

        await db.promise().query(
            "UPDATE users SET role = ? WHERE id = ?",
            [role, Number(targetUserId)]
        );

        if (oldRole !== role) {
            await addActivityLog(
                adminId,
                "ROLE_UPDATED",
                targetUserId,
                `Changed ${users[0].role} to ${role} for user ID ${targetUserId}`
            );
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "User role updated successfully"
        }));

    } catch (error) {
        console.log("Update role error:", error.message);

        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to update user role"
        }));
    }
}

// DELETE USER (PERMANENT DELETE)
async function deleteUser(req, res, adminId, targetUserId) {
    try {
        const isAdmin = await checkAdmin(adminId);

        if (!isAdmin) {
            res.writeHead(403, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Access denied. Admin only."
            }));
        }

        if (Number(adminId) === Number(targetUserId)) {
            res.writeHead(400, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "You cannot delete your own account"
            }));
        }

        const [result] = await db.promise().query(
            "DELETE FROM users WHERE id = ?",
            [Number(targetUserId)]
        );

        if (result.affectedRows === 0) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "User not found"
            }));
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "User deleted successfully"
        }));

    } catch (error) {
        console.log("Delete user error:", error.message);

        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to delete user. The user may have related records."
        }));
    }
}

// DEACTIVATE USER
async function deactivateUser(req, res, adminId, targetUserId) {
    try {
        const isAdmin = await checkAdmin(adminId);

        if (!isAdmin) {
            res.writeHead(403, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Access denied. Admin only."
            }));
        }

        if (Number(adminId) === Number(targetUserId)) {
            res.writeHead(400, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "You cannot deactivate your own account"
            }));
        }

        const [users] = await db.promise().query(
            "SELECT id, name, is_active FROM users WHERE id = ?",
            [Number(targetUserId)]
        );

        if (users.length === 0) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "User not found"
            }));
        }

        if (Number(users[0].is_active) === 1) {
            await db.promise().query(
                "UPDATE users SET is_active = 0 WHERE id = ?",
                [Number(targetUserId)]
            );

            await addActivityLog(
                adminId,
                "USER_DEACTIVATED",
                targetUserId,
                `Deactivated account of ${users[0].name}`
            );
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "User deactivated successfully"
        }));

    } catch (error) {
        console.log("Deactivate user error:", error.message);

        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to deactivate user"
        }));
    }
}

// REACTIVATE USER
async function reactivateUser(req, res, adminId, targetUserId) {
    try {
        const isAdmin = await checkAdmin(adminId);

        if (!isAdmin) {
            res.writeHead(403, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Access denied. Admin only."
            }));
        }

        const [users] = await db.promise().query(
            "SELECT id, name, is_active FROM users WHERE id = ?",
            [Number(targetUserId)]
        );

        if (users.length === 0) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "User not found"
            }));
        }

        if (Number(users[0].is_active) === 0) {
            await db.promise().query(
                "UPDATE users SET is_active = 1 WHERE id = ?",
                [Number(targetUserId)]
            );

            await addActivityLog(
                adminId,
                "USER_REACTIVATED",
                targetUserId,
                `Reactivated account of ${users[0].name}`
            );
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "User reactivated successfully"
        }));

    } catch (error) {
        console.log("Reactivate user error:", error.message);

        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to reactivate user"
        }));
    }
}

// ADMIN DASHBOARD ANALYTICS
async function getAdminAnalytics(req, res, adminId) {
    try {
        const isAdmin = await checkAdmin(adminId);

        if (!isAdmin) {
            res.writeHead(403, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Access denied. Admin only."
            }));
        }

        const [userStats] = await db.promise().query(`
            SELECT
                COUNT(*) AS totalUsers,
                SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS activeUsers,
                SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) AS inactiveUsers
            FROM users
        `);

        const [projectStats] = await db.promise().query(`
            SELECT COUNT(*) AS totalProjects
            FROM projects
        `);

        const [taskStats] = await db.promise().query(`
            SELECT
                COUNT(*) AS totalTasks,
                SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) AS completedTasks,
                SUM(CASE WHEN status = 'TODO' THEN 1 ELSE 0 END) AS pendingTasks,
                SUM(CASE WHEN status = 'IN_PROGRESS' THEN 1 ELSE 0 END) AS inProgressTasks
            FROM tasks
        `);

        const analytics = {
            totalUsers: Number(userStats[0].totalUsers || 0),
            activeUsers: Number(userStats[0].activeUsers || 0),
            inactiveUsers: Number(userStats[0].inactiveUsers || 0),
            totalProjects: Number(projectStats[0].totalProjects || 0),
            totalTasks: Number(taskStats[0].totalTasks || 0),
            completedTasks: Number(taskStats[0].completedTasks || 0),
            pendingTasks: Number(taskStats[0].pendingTasks || 0),
            inProgressTasks: Number(taskStats[0].inProgressTasks || 0)
        };

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Admin analytics fetched successfully",
            analytics
        }));

    } catch (error) {
        console.log("Admin analytics error:", error.message);

        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to fetch admin analytics"
        }));
    }
}

module.exports = {
    getAllUsers,
    updateUserRole,
    deleteUser,
    deactivateUser,
    reactivateUser,
    getAdminAnalytics
};
