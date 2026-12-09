const db = require("../config/db");

// SEND TEAM MESSAGE
function sendMessage(req, res, data) {
    const { team_id, user_id, message } = data;

    if (!team_id || !user_id || !message || !message.trim()) {
        return res.writeHead(400, {
            "Content-Type": "application/json"
        }).end(JSON.stringify({
            message: "All fields are required"
        }));
    }

    const query = `
        INSERT INTO team_messages (team_id, user_id, message)
        VALUES (?, ?, ?)
    `;

    db.query(
        query,
        [team_id, user_id, message.trim()],
        (err, result) => {
            if (err) {
                console.error(err);

                return res.writeHead(500, {
                    "Content-Type": "application/json"
                }).end(JSON.stringify({
                    message: "Failed to send message"
                }));
            }

            res.writeHead(201, {
                "Content-Type": "application/json"
            });

            res.end(JSON.stringify({
                message: "Message sent successfully",
                messageId: result.insertId
            }));
        }
    );
}

// GET TEAM CHAT MESSAGES
function getTeamMessages(req, res, teamId) {
    const query = `
        SELECT
            team_messages.id,
            team_messages.team_id,
            team_messages.user_id,
            team_messages.message,
            team_messages.created_at,
            users.name AS sender_name
        FROM team_messages
        JOIN users ON team_messages.user_id = users.id
        WHERE team_messages.team_id = ?
        ORDER BY team_messages.created_at ASC
    `;

    db.query(query, [teamId], (err, results) => {
        if (err) {
            console.error(err);

            return res.writeHead(500, {
                "Content-Type": "application/json"
            }).end(JSON.stringify({
                message: "Failed to fetch messages"
            }));
        }

        res.writeHead(200, {
            "Content-Type": "application/json"
        });

        res.end(JSON.stringify({
            messages: results
        }));
    });
}

module.exports = {
    sendMessage,
    getTeamMessages
};