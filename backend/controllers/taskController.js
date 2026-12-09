
const db = require("../config/db");
const { addTaskActivityLog } = require("./taskActivityController");

// CREATE NOTIFICATION
function sendNotification(userId, taskId, message) {
    if (!userId || !message) return;

    db.query(
        `INSERT INTO notifications (user_id, task_id, message)
         VALUES (?, ?, ?)`,
        [Number(userId), taskId || null, message],
        (err) => {
            if (err) console.log("Notification error:", err.message);
        }
    );
}

// AUTOMATIC TASK DEADLINE REMINDERS
function generateTaskDeadlineReminders() {
    const query = `
        SELECT
            id,
            title,
            assigned_to,
            due_date,
            CASE
                WHEN DATE(due_date) < CURDATE() THEN 'OVERDUE'
                ELSE 'DUE_SOON'
            END AS reminder_type
        FROM tasks
        WHERE assigned_to IS NOT NULL
          AND due_date IS NOT NULL
          AND status != 'DONE'
          AND is_deleted = 0
          AND (
              DATE(due_date) = DATE_ADD(CURDATE(), INTERVAL 1 DAY)
              OR DATE(due_date) < CURDATE()
          )
    `;

    db.query(query, (err, tasks) => {
        if (err) {
            console.log("Deadline reminder error:", err.message);
            return;
        }

        tasks.forEach((task) => {
            const message =
                task.reminder_type === "OVERDUE"
                    ? `Your task "${task.title}" is overdue. Please complete it.`
                    : `Reminder: Your task "${task.title}" is due tomorrow.`;

            const insertQuery = `
                INSERT INTO notifications (user_id, task_id, message)
                SELECT ?, ?, ?
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM notifications
                    WHERE user_id = ?
                      AND task_id = ?
                      AND message = ?
                      AND DATE(created_at) = CURDATE()
                )
            `;

            db.query(
                insertQuery,
                [
                    task.assigned_to,
                    task.id,
                    message,
                    task.assigned_to,
                    task.id,
                    message
                ],
                (insertErr) => {
                    if (insertErr) {
                        console.log(
                            "Deadline notification insert error:",
                            insertErr.message
                        );
                    }
                }
            );
        });

        console.log(
            `Deadline reminder check completed. Tasks found: ${tasks.length}`
        );
    });
}

// CREATE TASK
function createTask(req, res, data) {
    const {
        title, description, project_id, assigned_to,
        priority, due_date, user_id
    } = data;

    if (!title || !title.trim()) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ message: "Task title is required" }));
    }

    if (!project_id) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ message: "Please select a project" }));
    }

    const taskPriority = priority || "MEDIUM";
    const allowedPriorities = ["LOW", "MEDIUM", "HIGH"];

    if (!allowedPriorities.includes(taskPriority)) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ message: "Invalid task priority" }));
    }

    const query = `
        INSERT INTO tasks
        (title, description, project_id, assigned_to, priority, due_date)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.query(query, [
        title.trim(),
        description || null,
        Number(project_id),
        assigned_to ? Number(assigned_to) : null,
        taskPriority,
        due_date || null
    ], (err, result) => {
        if (err) {
            console.log("Create task error:", err.message);
            res.writeHead(500, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({ message: "Failed to create task" }));
        }

        const taskId = result.insertId;

        addTaskActivityLog(
            user_id,
            taskId,
            "TASK_CREATED",
            `Created task: ${title.trim()}`
        );

        if (assigned_to) {
            sendNotification(
                assigned_to,
                taskId,
                `You have been assigned a new task: ${title.trim()}`
            );

            if (taskPriority === "HIGH") {
                sendNotification(
                    assigned_to,
                    taskId,
                    `HIGH PRIORITY ALERT: Your task "${title.trim()}" needs immediate attention.`
                );
            }
        }

        res.writeHead(201, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
            message: "Task created successfully",
            taskId
        }));
    });
}

// GET ALL ACTIVE TASKS
function getTasks(req, res) {
    const query = `
        SELECT
            tasks.*,
            projects.name AS project_name,
            users.name AS assigned_employee
        FROM tasks
        LEFT JOIN projects ON tasks.project_id = projects.id
        LEFT JOIN users ON tasks.assigned_to = users.id
        WHERE tasks.is_deleted = 0
        ORDER BY tasks.id DESC
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.log("Get tasks error:", err.message);
            res.writeHead(500, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({ message: "Failed to fetch tasks" }));
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(results));
    });
}

// GET EMPLOYEES
function getEmployees(req, res) {
    const query = `
        SELECT id, name, email, role
        FROM users
        WHERE role = 'EMPLOYEE'
        ORDER BY name ASC
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.log("Get employees error:", err.message);
            res.writeHead(500, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({ message: "Failed to fetch employees" }));
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(results));
    });
}

// UPDATE TASK STATUS
function updateTaskStatus(req, res, taskId, data) {
    const { status, user_id } = data;
    const allowedStatuses = ["TODO", "IN_PROGRESS", "DONE"];

    if (!allowedStatuses.includes(status)) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ message: "Invalid task status" }));
    }

    db.query(
        "UPDATE tasks SET status = ? WHERE id = ? AND is_deleted = 0",
        [status, taskId],
        (err, result) => {
            if (err) {
                console.log("Update task status error:", err.message);
                res.writeHead(500, { "Content-Type": "application/json" });
                return res.end(JSON.stringify({ message: "Failed to update task status" }));
            }

            if (result.affectedRows === 0) {
                return db.query(
                    "SELECT id FROM tasks WHERE id = ? AND is_deleted = 0",
                    [taskId],
                    (selectErr, rows) => {
                        if (selectErr) {
                            res.writeHead(500, { "Content-Type": "application/json" });
                            return res.end(JSON.stringify({ message: "Failed to verify task" }));
                        }

                        if (rows.length === 0) {
                            res.writeHead(404, { "Content-Type": "application/json" });
                            return res.end(JSON.stringify({ message: "Task not found" }));
                        }

                        res.writeHead(200, { "Content-Type": "application/json" });
                        res.end(JSON.stringify({ message: "Task status is already up to date" }));
                    }
                );
            }

            db.query(
                "SELECT title, assigned_to FROM tasks WHERE id = ? AND is_deleted = 0",
                [taskId],
                (selectErr, rows) => {
                    if (!selectErr && rows.length > 0) {
                        const task = rows[0];

                        addTaskActivityLog(
                            user_id,
                            taskId,
                            "TASK_STATUS_UPDATED",
                            `Changed status of "${task.title}" to ${status.replace("_", " ")}`
                        );

                        if (task.assigned_to) {
                            sendNotification(
                                task.assigned_to,
                                taskId,
                                `The status of your task "${task.title}" changed to ${status.replace("_", " ")}.`
                            );
                        }
                    }

                    res.writeHead(200, { "Content-Type": "application/json" });
                    res.end(JSON.stringify({ message: "Task status updated successfully" }));
                }
            );
        }
    );
}

// UPDATE COMPLETE TASK DETAILS
function updateTask(req, res, taskId, data) {
    const {
        title, description, project_id, assigned_to,
        priority, due_date, user_id
    } = data;

    if (!title || !title.trim() || !project_id) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Task title and project are required"
        }));
    }

    const taskPriority = priority || "MEDIUM";
    const allowedPriorities = ["LOW", "MEDIUM", "HIGH"];

    if (!allowedPriorities.includes(taskPriority)) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ message: "Invalid task priority" }));
    }

    db.query(
        "SELECT id, priority, assigned_to FROM tasks WHERE id = ? AND is_deleted = 0",
        [Number(taskId)],
        (oldTaskErr, oldTaskRows) => {
            if (oldTaskErr) {
                console.log("Get old task details error:", oldTaskErr.message);
                res.writeHead(500, { "Content-Type": "application/json" });
                return res.end(JSON.stringify({
                    message: "Failed to retrieve old task details"
                }));
            }

            if (oldTaskRows.length === 0) {
                res.writeHead(404, { "Content-Type": "application/json" });
                return res.end(JSON.stringify({ message: "Task not found" }));
            }

            const oldTask = oldTaskRows[0];

            const query = `
                UPDATE tasks
                SET title = ?,
                    description = ?,
                    project_id = ?,
                    assigned_to = ?,
                    priority = ?,
                    due_date = ?
                WHERE id = ? AND is_deleted = 0
            `;

            db.query(query, [
                title.trim(),
                description || null,
                Number(project_id),
                assigned_to ? Number(assigned_to) : null,
                taskPriority,
                due_date || null,
                Number(taskId)
            ], (err) => {
                if (err) {
                    console.log("Update task error:", err.message);
                    res.writeHead(500, { "Content-Type": "application/json" });
                    return res.end(JSON.stringify({ message: "Failed to update task" }));
                }

                addTaskActivityLog(
                    user_id,
                    taskId,
                    "TASK_UPDATED",
                    `Updated details of task: ${title.trim()}`
                );

                if (assigned_to) {
                    sendNotification(
                        assigned_to,
                        taskId,
                        `The details of your task "${title.trim()}" have been updated.`
                    );

                    const priorityChangedToHigh =
                        taskPriority === "HIGH" &&
                        (
                            oldTask.priority !== "HIGH" ||
                            Number(oldTask.assigned_to) !== Number(assigned_to)
                        );

                    if (priorityChangedToHigh) {
                        sendNotification(
                            assigned_to,
                            taskId,
                            `HIGH PRIORITY ALERT: Your task "${title.trim()}" needs immediate attention.`
                        );
                    }
                }

                res.writeHead(200, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ message: "Task updated successfully" }));
            });
        }
    );
}

// SOFT DELETE TASK - MOVE TO RECYCLE BIN
function deleteTask(req, res, taskId, userId) {
    const query = `
        UPDATE tasks
        SET is_deleted = 1
        WHERE id = ?
          AND is_deleted = 0
    `;

    db.query(query, [Number(taskId)], (err, result) => {
        if (err) {
            console.log("Delete task error:", err.message);
            res.writeHead(500, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Failed to move task to recycle bin"
            }));
        }

        if (result.affectedRows === 0) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Task not found or already deleted"
            }));
        }

        addTaskActivityLog(
            userId,
            null,
            "TASK_DELETED",
            `Moved task ID ${taskId} to Recycle Bin`
        );

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
            message: "Task moved to Recycle Bin successfully"
        }));
    });
}

// ADD COMMENT
function addComment(req, res, data) {
    const { task_id, user_id, message } = data;

    if (!task_id || !user_id || !message || !message.trim()) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Task, user and comment are required"
        }));
    }

    db.query(
        "SELECT title, assigned_to FROM tasks WHERE id = ? AND is_deleted = 0",
        [Number(task_id)],
        (taskErr, taskRows) => {
            if (taskErr) {
                console.log("Find task for comment error:", taskErr.message);
                res.writeHead(500, { "Content-Type": "application/json" });
                return res.end(JSON.stringify({ message: "Failed to find task" }));
            }

            if (taskRows.length === 0) {
                res.writeHead(404, { "Content-Type": "application/json" });
                return res.end(JSON.stringify({ message: "Task not found" }));
            }

            db.query(
                `INSERT INTO comments (task_id, user_id, message)
                 VALUES (?, ?, ?)`,
                [Number(task_id), Number(user_id), message.trim()],
                (err, result) => {
                    if (err) {
                        console.log("Add comment error:", err.message);
                        res.writeHead(500, { "Content-Type": "application/json" });
                        return res.end(JSON.stringify({ message: "Failed to add comment" }));
                    }

                    const task = taskRows[0];

                    if (task.assigned_to && Number(task.assigned_to) !== Number(user_id)) {
                        sendNotification(
                            task.assigned_to,
                            task_id,
                            `A new comment was added to your task "${task.title}".`
                        );
                    }

                    res.writeHead(201, { "Content-Type": "application/json" });
                    res.end(JSON.stringify({
                        message: "Comment added successfully",
                        commentId: result.insertId
                    }));
                }
            );
        }
    );
}

// GET COMMENTS
function getComments(req, res, taskId) {
    const query = `
        SELECT
            comments.id,
            comments.task_id,
            comments.user_id,
            comments.message,
            comments.created_at,
            users.name AS user_name
        FROM comments
        LEFT JOIN users ON comments.user_id = users.id
        WHERE comments.task_id = ?
        ORDER BY comments.created_at ASC
    `;

    db.query(query, [taskId], (err, results) => {
        if (err) {
            console.log("Get comments error:", err.message);
            res.writeHead(500, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({ message: "Failed to fetch comments" }));
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(results));
    });
}

// GET DASHBOARD STATISTICS
function getDashboardStats(req, res) {
    const query = `
        SELECT
            (SELECT COUNT(*) FROM projects) AS totalProjects,
            (SELECT COUNT(*) FROM tasks WHERE is_deleted = 0) AS totalTasks,
            (SELECT COUNT(*) FROM tasks WHERE status = 'DONE' AND is_deleted = 0) AS completedTasks,
            (SELECT COUNT(*) FROM tasks WHERE status != 'DONE' AND is_deleted = 0) AS pendingTasks
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.log("Dashboard statistics error:", err.message);
            res.writeHead(500, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Failed to fetch dashboard statistics"
            }));
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(results[0]));
    });
}

// GET PROJECT PROGRESS
function getProjectProgress(req, res) {
    const query = `
        SELECT
            projects.id AS project_id,
            projects.name AS project_name,
            COUNT(tasks.id) AS total_tasks,
            COALESCE(SUM(CASE WHEN tasks.status = 'DONE' THEN 1 ELSE 0 END), 0) AS completed_tasks,
            COALESCE(SUM(CASE WHEN tasks.id IS NOT NULL AND tasks.status != 'DONE' THEN 1 ELSE 0 END), 0) AS pending_tasks,
            CASE
                WHEN COUNT(tasks.id) = 0 THEN 0
                ELSE ROUND(
                    SUM(CASE WHEN tasks.status = 'DONE' THEN 1 ELSE 0 END)
                    * 100.0 / COUNT(tasks.id), 2
                )
            END AS completion_percentage
        FROM projects
        LEFT JOIN tasks
            ON projects.id = tasks.project_id
            AND tasks.is_deleted = 0
        GROUP BY projects.id, projects.name
        ORDER BY projects.id DESC
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.log("Project progress error:", err.message);
            res.writeHead(500, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({ message: "Failed to fetch project progress" }));
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(results));
    });
}

// GET EMPLOYEE PERFORMANCE ANALYTICS
function getEmployeePerformance(req, res) {
    const query = `
        SELECT
            users.id AS employee_id,
            users.name AS employee_name,
            users.email AS employee_email,
            COUNT(tasks.id) AS total_tasks,
            COALESCE(SUM(
                CASE WHEN tasks.status = 'DONE' THEN 1 ELSE 0 END
            ), 0) AS completed_tasks,
            COALESCE(SUM(
                CASE
                    WHEN tasks.id IS NOT NULL AND tasks.status != 'DONE'
                    THEN 1 ELSE 0
                END
            ), 0) AS pending_tasks,
            COALESCE(SUM(
                CASE WHEN tasks.status = 'TODO' THEN 1 ELSE 0 END
            ), 0) AS todo_tasks,
            COALESCE(SUM(
                CASE WHEN tasks.status = 'IN_PROGRESS' THEN 1 ELSE 0 END
            ), 0) AS in_progress_tasks,
            COALESCE(SUM(
                CASE
                    WHEN tasks.id IS NOT NULL
                    AND tasks.due_date < CURDATE()
                    AND tasks.status != 'DONE'
                    THEN 1 ELSE 0
                END
            ), 0) AS overdue_tasks,
            CASE
                WHEN COUNT(tasks.id) = 0 THEN 0
                ELSE ROUND(
                    SUM(CASE WHEN tasks.status = 'DONE' THEN 1 ELSE 0 END)
                    * 100.0 / COUNT(tasks.id),
                    2
                )
            END AS completion_percentage
        FROM users
        LEFT JOIN tasks
            ON users.id = tasks.assigned_to
            AND tasks.is_deleted = 0
        WHERE users.role = 'EMPLOYEE'
        GROUP BY users.id, users.name, users.email
        ORDER BY completion_percentage DESC, users.name ASC
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.log("Employee performance error:", err.message);
            res.writeHead(500, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Failed to fetch employee performance"
            }));
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
            message: "Employee performance fetched successfully",
            employees: results
        }));
    });
}

// ADD TASK DEPENDENCY
function addTaskDependency(req, res, data) {
    const { task_id, depends_on_task_id } = data;

    const taskId = Number(task_id);
    const dependsOnTaskId = Number(depends_on_task_id);

    if (
        !Number.isInteger(taskId) ||
        !Number.isInteger(dependsOnTaskId) ||
        taskId <= 0 ||
        dependsOnTaskId <= 0
    ) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Valid task IDs are required"
        }));
    }

    if (taskId === dependsOnTaskId) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "A task cannot depend on itself"
        }));
    }

    db.query(
        "SELECT id FROM tasks WHERE id IN (?, ?) AND is_deleted = 0",
        [taskId, dependsOnTaskId],
        (err, tasks) => {
            if (err) {
                res.writeHead(500, { "Content-Type": "application/json" });
                return res.end(JSON.stringify({
                    message: "Failed to verify tasks"
                }));
            }

            if (tasks.length !== 2) {
                res.writeHead(404, { "Content-Type": "application/json" });
                return res.end(JSON.stringify({
                    message: "One or both active tasks were not found"
                }));
            }

            db.query(
                "SELECT task_id, depends_on_task_id FROM task_dependencies",
                (dependencyErr, dependencies) => {
                    if (dependencyErr) {
                        res.writeHead(500, {
                            "Content-Type": "application/json"
                        });
                        return res.end(JSON.stringify({
                            message: "Failed to check dependencies"
                        }));
                    }

                    const graph = {};

                    dependencies.forEach((dependency) => {
                        const from = Number(dependency.task_id);
                        const to = Number(dependency.depends_on_task_id);

                        if (!graph[from]) {
                            graph[from] = [];
                        }

                        graph[from].push(to);
                    });

                    const visited = new Set();
                    const stack = [dependsOnTaskId];

                    while (stack.length > 0) {
                        const current = stack.pop();

                        if (current === taskId) {
                            res.writeHead(400, {
                                "Content-Type": "application/json"
                            });
                            return res.end(JSON.stringify({
                                message: "Circular task dependency is not allowed"
                            }));
                        }

                        if (visited.has(current)) {
                            continue;
                        }

                        visited.add(current);

                        (graph[current] || []).forEach((nextTask) => {
                            stack.push(nextTask);
                        });
                    }

                    db.query(
                        `INSERT INTO task_dependencies
                         (task_id, depends_on_task_id)
                         VALUES (?, ?)`,
                        [taskId, dependsOnTaskId],
                        (insertErr, result) => {
                            if (insertErr) {
                                if (insertErr.code === "ER_DUP_ENTRY") {
                                    res.writeHead(409, {
                                        "Content-Type": "application/json"
                                    });
                                    return res.end(JSON.stringify({
                                        message: "This dependency already exists"
                                    }));
                                }

                                console.log(
                                    "Add task dependency error:",
                                    insertErr.message
                                );

                                res.writeHead(500, {
                                    "Content-Type": "application/json"
                                });
                                return res.end(JSON.stringify({
                                    message: "Failed to add task dependency"
                                }));
                            }

                            res.writeHead(201, {
                                "Content-Type": "application/json"
                            });
                            res.end(JSON.stringify({
                                message: "Task dependency added successfully",
                                dependencyId: result.insertId
                            }));
                        }
                    );
                }
            );
        }
    );
}

// GET TASK DEPENDENCIES
function getTaskDependencies(req, res, taskId) {
    const query = `
        SELECT
            task_dependencies.id AS dependency_id,
            task_dependencies.task_id,
            task_dependencies.depends_on_task_id,
            tasks.title AS dependency_title,
            tasks.status AS dependency_status,
            tasks.priority AS dependency_priority,
            tasks.due_date AS dependency_due_date
        FROM task_dependencies
        INNER JOIN tasks
            ON task_dependencies.depends_on_task_id = tasks.id
        WHERE task_dependencies.task_id = ?
          AND tasks.is_deleted = 0
        ORDER BY task_dependencies.id DESC
    `;

    db.query(query, [Number(taskId)], (err, results) => {
        if (err) {
            console.log("Get task dependencies error:", err.message);

            res.writeHead(500, {
                "Content-Type": "application/json"
            });

            return res.end(JSON.stringify({
                message: "Failed to fetch task dependencies"
            }));
        }

        res.writeHead(200, {
            "Content-Type": "application/json"
        });

        res.end(JSON.stringify({
            dependencies: results
        }));
    });
}

// REMOVE TASK DEPENDENCY
function removeTaskDependency(req, res, taskId, dependsOnTaskId) {
    db.query(
        `DELETE FROM task_dependencies
         WHERE task_id = ?
         AND depends_on_task_id = ?`,
        [Number(taskId), Number(dependsOnTaskId)],
        (err, result) => {
            if (err) {
                console.log("Remove task dependency error:", err.message);

                res.writeHead(500, {
                    "Content-Type": "application/json"
                });

                return res.end(JSON.stringify({
                    message: "Failed to remove task dependency"
                }));
            }

            if (result.affectedRows === 0) {
                res.writeHead(404, {
                    "Content-Type": "application/json"
                });

                return res.end(JSON.stringify({
                    message: "Task dependency not found"
                }));
            }

            res.writeHead(200, {
                "Content-Type": "application/json"
            });

            res.end(JSON.stringify({
                message: "Task dependency removed successfully"
            }));
        }
    );
}

// GET DELETED TASKS
function getDeletedTasks(req, res) {
    const query = `
        SELECT
            tasks.*,
            projects.name AS project_name,
            users.name AS assigned_employee
        FROM tasks
        LEFT JOIN projects ON tasks.project_id = projects.id
        LEFT JOIN users ON tasks.assigned_to = users.id
        WHERE tasks.is_deleted = 1
        ORDER BY tasks.id DESC
    `;

    db.query(query, (err, results) => {
        if (err) {
            console.log("Get deleted tasks error:", err.message);
            res.writeHead(500, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Failed to fetch deleted tasks"
            }));
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(results));
    });
}

// RESTORE DELETED TASK
function restoreTask(req, res, taskId, userId) {
    const query = `
        UPDATE tasks
        SET is_deleted = 0
        WHERE id = ?
          AND is_deleted = 1
    `;

    db.query(query, [Number(taskId)], (err, result) => {
        if (err) {
            console.log("Restore task error:", err.message);
            res.writeHead(500, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Failed to restore task"
            }));
        }

        if (result.affectedRows === 0) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Deleted task not found"
            }));
        }

        addTaskActivityLog(
            userId,
            Number(taskId),
            "TASK_RESTORED",
            `Restored task ID ${taskId} from Recycle Bin`
        );

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
            message: "Task restored successfully"
        }));
    });
}

// PERMANENTLY DELETE TASK
function permanentlyDeleteTask(req, res, taskId, userId) {
    const query = `
        DELETE FROM tasks
        WHERE id = ?
          AND is_deleted = 1
    `;

    db.query(query, [Number(taskId)], (err, result) => {
        if (err) {
            console.log("Permanent delete error:", err.message);
            res.writeHead(500, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Failed to permanently delete task"
            }));
        }

        if (result.affectedRows === 0) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Deleted task not found"
            }));
        }

        addTaskActivityLog(
            userId,
            null,
            "TASK_PERMANENTLY_DELETED",
            `Permanently deleted task ID ${taskId}`
        );

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
            message: "Task permanently deleted"
        }));
    });
}


// EXPORT ALL FUNCTIONS
module.exports = {
    createTask,
    getTasks,
    getEmployees,
    updateTaskStatus,
    updateTask,
    deleteTask,
    addComment,
    getComments,
    getDashboardStats,
    getProjectProgress,
    getEmployeePerformance,
    generateTaskDeadlineReminders,
    addTaskDependency,
    getTaskDependencies,
    removeTaskDependency,
    getDeletedTasks,
restoreTask,
permanentlyDeleteTask
};
