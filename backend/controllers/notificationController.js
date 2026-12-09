
const db = require("../config/db");

// GET USER NOTIFICATIONS
function getNotifications(req, res, userId) {
    const query = `
        SELECT
            n.id,
            n.user_id,
            n.task_id,
            n.message,
            n.is_read,
            n.created_at,
            t.title AS task_title
        FROM notifications n
        LEFT JOIN tasks t ON n.task_id = t.id
        WHERE n.user_id = ?
        ORDER BY n.created_at DESC
    `;

    db.query(query, [Number(userId)], (err, results) => {
        if (err) {
            console.log("Get notifications error:", err.message);

            res.writeHead(500, {
                "Content-Type": "application/json"
            });

            return res.end(JSON.stringify({
                message: "Failed to fetch notifications"
            }));
        }

        res.writeHead(200, {
            "Content-Type": "application/json"
        });

        res.end(JSON.stringify(results));
    });
}

// MARK ONE NOTIFICATION AS READ
function markNotificationRead(req, res, notificationId, userId) {
    const query = `
        UPDATE notifications
        SET is_read = TRUE
        WHERE id = ? AND user_id = ?
    `;

    db.query(
        query,
        [Number(notificationId), Number(userId)],
        (err, result) => {
            if (err) {
                console.log("Mark notification error:", err.message);

                res.writeHead(500, {
                    "Content-Type": "application/json"
                });

                return res.end(JSON.stringify({
                    message: "Failed to update notification"
                }));
            }

            if (result.affectedRows === 0) {
                res.writeHead(404, {
                    "Content-Type": "application/json"
                });

                return res.end(JSON.stringify({
                    message: "Notification not found"
                }));
            }

            res.writeHead(200, {
                "Content-Type": "application/json"
            });

            res.end(JSON.stringify({
                message: "Notification marked as read"
            }));
        }
    );
}

// MARK ALL NOTIFICATIONS AS READ
function markAllNotificationsRead(req, res, userId) {
    const query = `
        UPDATE notifications
        SET is_read = TRUE
        WHERE user_id = ?
    `;

    db.query(query, [Number(userId)], (err) => {
        if (err) {
            console.log("Mark all notifications error:", err.message);

            res.writeHead(500, {
                "Content-Type": "application/json"
            });

            return res.end(JSON.stringify({
                message: "Failed to update notifications"
            }));
        }

        res.writeHead(200, {
            "Content-Type": "application/json"
        });

        res.end(JSON.stringify({
            message: "All notifications marked as read"
        }));
    });
}

// EXPORT FUNCTIONS
module.exports = {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead
};
