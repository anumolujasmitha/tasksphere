
const db = require("../config/db");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const Busboy = require("busboy");

const uploadDirectory = path.join(
    __dirname,
    "../uploads/task-attachments"
);

fs.mkdirSync(uploadDirectory, { recursive: true });

// UPLOAD TASK ATTACHMENT
function uploadTaskAttachment(req, res, taskId) {
    let busboy;

    try {
        busboy = Busboy({
            headers: req.headers,
            limits: {
                fileSize: 10 * 1024 * 1024,
                files: 1
            }
        });
    } catch (error) {
        return res.writeHead(400, {
            "Content-Type": "application/json"
        }).end(JSON.stringify({
            message: "Invalid upload request"
        }));
    }

    let userId = null;
    let originalFileName = "";
    let savedFileName = "";
    let fileReceived = false;
    let fileTooLarge = false;
    let uploadError = false;

    const fileWrites = [];

    busboy.on("field", (fieldName, value) => {
        if (fieldName === "user_id") {
            userId = Number(value);
        }
    });

    busboy.on("file", (fieldName, file, info) => {
        if (fieldName !== "file" || fileReceived) {
            file.resume();
            return;
        }

        fileReceived = true;

        originalFileName = path.basename(info.filename);

        const extension = path.extname(originalFileName).toLowerCase();

        const allowedExtensions = [
            ".pdf",
            ".doc",
            ".docx",
            ".png",
            ".jpg",
            ".jpeg",
            ".txt"
        ];

        if (!allowedExtensions.includes(extension)) {
            uploadError = true;
            file.resume();
            return;
        }

        savedFileName = `${crypto.randomUUID()}${extension}`;

        const filePath = path.join(
            uploadDirectory,
            savedFileName
        );

        const writeStream = fs.createWriteStream(filePath);

        file.on("limit", () => {
            fileTooLarge = true;
        });

        const writePromise = new Promise((resolve, reject) => {
            writeStream.on("finish", resolve);
            writeStream.on("error", reject);
            file.on("error", reject);
        });

        file.pipe(writeStream);

        fileWrites.push(writePromise);
    });

    busboy.on("filesLimit", () => {
        uploadError = true;
    });

    busboy.on("error", error => {
        console.error("Upload error:", error);

        res.writeHead(400, {
            "Content-Type": "application/json"
        });

        res.end(JSON.stringify({
            message: "File upload failed"
        }));
    });

    busboy.on("close", async () => {
        try {
            await Promise.all(fileWrites);

            if (fileTooLarge || uploadError || !fileReceived) {
                if (savedFileName) {
                    fs.unlinkSync(
                        path.join(uploadDirectory, savedFileName)
                    );
                }

                const message = fileTooLarge
                    ? "File size must not exceed 10 MB"
                    : "Invalid file or file type";

                return res.writeHead(400, {
                    "Content-Type": "application/json"
                }).end(JSON.stringify({ message }));
            }

            if (!userId || !Number.isInteger(userId) || !taskId) {
                fs.unlinkSync(
                    path.join(uploadDirectory, savedFileName)
                );

                return res.writeHead(400, {
                    "Content-Type": "application/json"
                }).end(JSON.stringify({
                    message: "Valid user ID is required"
                }));
            }

            const query = `
                INSERT INTO task_attachments
                (task_id, user_id, file_name, file_path)
                VALUES (?, ?, ?, ?)
            `;

            const relativePath = path.join(
                "uploads",
                "task-attachments",
                savedFileName
            );

            db.query(
                query,
                [taskId, userId, originalFileName, relativePath],
                (err, result) => {
                    if (err) {
                        console.error(err);

                        fs.unlinkSync(
                            path.join(uploadDirectory, savedFileName)
                        );

                        return res.writeHead(500, {
                            "Content-Type": "application/json"
                        }).end(JSON.stringify({
                            message: "Failed to save attachment details"
                        }));
                    }

                    res.writeHead(201, {
                        "Content-Type": "application/json"
                    });

                    res.end(JSON.stringify({
                        message: "File uploaded successfully",
                        attachmentId: result.insertId
                    }));
                }
            );

        } catch (error) {
            console.error(error);

            res.writeHead(500, {
                "Content-Type": "application/json"
            });

            res.end(JSON.stringify({
                message: "Unable to process uploaded file"
            }));
        }
    });

    req.pipe(busboy);
}

// GET TASK ATTACHMENTS
function getTaskAttachments(req, res, taskId) {
    const query = `
        SELECT
            id,
            task_id,
            user_id,
            file_name,
            uploaded_at
        FROM task_attachments
        WHERE task_id = ?
        ORDER BY uploaded_at DESC
    `;

    db.query(query, [taskId], (err, results) => {
        if (err) {
            console.error(err);

            return res.writeHead(500, {
                "Content-Type": "application/json"
            }).end(JSON.stringify({
                message: "Failed to fetch attachments"
            }));
        }

        res.writeHead(200, {
            "Content-Type": "application/json"
        });

        res.end(JSON.stringify({
            attachments: results
        }));
    });
}

 // DOWNLOAD TASK ATTACHMENT
function downloadTaskAttachment(req, res, attachmentId) {
    const query = `
        SELECT file_name, file_path
        FROM task_attachments
        WHERE id = ?
    `;

    db.query(query, [attachmentId], (err, results) => {
        if (err) {
            console.error(err);

            return res.writeHead(500, {
                "Content-Type": "application/json"
            }).end(JSON.stringify({
                message: "Failed to find attachment"
            }));
        }

        if (results.length === 0) {
            return res.writeHead(404, {
                "Content-Type": "application/json"
            }).end(JSON.stringify({
                message: "Attachment not found"
            }));
        }

        const file = results[0];

        const absolutePath = path.resolve(
            __dirname,
            "..",
            file.file_path
        );

        if (!absolutePath.startsWith(uploadDirectory + path.sep)) {
            return res.writeHead(403).end();
        }

        if (!fs.existsSync(absolutePath)) {
            return res.writeHead(404, {
                "Content-Type": "application/json"
            }).end(JSON.stringify({
                message: "File not found on server"
            }));
        }

        res.writeHead(200, {
            "Content-Type": "application/octet-stream",
            "Content-Disposition":
                `attachment; filename="${path.basename(file.file_name)}"`
        });

        const stream = fs.createReadStream(absolutePath);

        stream.on("error", error => {
            console.error(error);

            if (!res.headersSent) {
                res.writeHead(500);
            }

            res.end();
        });

        stream.pipe(res);
    });
}


module.exports = {
    uploadTaskAttachment,
    getTaskAttachments,
    downloadTaskAttachment
};
