
const http = require("http");
const url = require("url");

const {
    registerUser,
    loginUser,
    getUserProfile,
    updateUserProfile,
    changePassword
} = require("./controllers/authController");

const {
    getAllUsers,
    updateUserRole,
    deleteUser,
    deactivateUser,
    reactivateUser,
    getAdminAnalytics
} = require("./controllers/adminController");

const { getActivityLogs } = require("./controllers/activityController");
const { getTaskActivityLogs } = require("./controllers/taskActivityController");

const {
    createTeam,
    getTeams,
    addTeamMember,
    getTeamMembers,
    removeTeamMember,
    getTeamPerformance
} = require("./controllers/teamController");

const {
    sendMessage,
    getTeamMessages
} = require("./controllers/chatController");

const {
    createProject,
    getProjects,
    updateProject,
    deleteProject
} = require("./controllers/projectController");

const {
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
} = require("./controllers/taskController");

const {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead
} = require("./controllers/notificationController");

// TASK ATTACHMENTS
const {
    uploadTaskAttachment,
    getTaskAttachments,
    downloadTaskAttachment
} = require("./controllers/attachmentController");

// GLOBAL SEARCH
const {
    globalSearch
} = require("./controllers/searchController");

const PORT = 5002;

const server = http.createServer((req, res) => {

    // CORS
    res.setHeader("Access-Control-Allow-Origin", "http://localhost:5173");
    res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, DELETE, OPTIONS"
    );
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    // OPTIONS REQUEST
    if (req.method === "OPTIONS") {
        res.writeHead(204);
        return res.end();
    }

    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;

    // UPLOAD TASK ATTACHMENT
    if (
        req.method === "POST" &&
        /^\/api\/tasks\/\d+\/attachments$/.test(pathname)
    ) {
        const taskId = pathname.split("/")[3];
        return uploadTaskAttachment(req, res, taskId);
    }

    // GET TASK ATTACHMENTS
    if (
        req.method === "GET" &&
        /^\/api\/tasks\/\d+\/attachments$/.test(pathname)
    ) {
        const taskId = pathname.split("/")[3];
        return getTaskAttachments(req, res, taskId);
    }

    // DOWNLOAD TASK ATTACHMENT
    if (
        req.method === "GET" &&
        /^\/api\/attachments\/\d+\/download$/.test(pathname)
    ) {
        const attachmentId = pathname.split("/")[3];
        return downloadTaskAttachment(req, res, attachmentId);
    }

    // JSON BODY PARSER
    let body = "";

    req.on("data", chunk => {
        body += chunk.toString();
    });

    req.on("end", () => {

        let data = {};

        try {
            data = body ? JSON.parse(body) : {};
        } catch (error) {
            res.writeHead(400, {
                "Content-Type": "application/json"
            });

            return res.end(JSON.stringify({
                message: "Invalid JSON data"
            }));
        }

        // HOME
        if (req.method === "GET" && pathname === "/") {
            res.writeHead(200, {
                "Content-Type": "text/plain"
            });

            return res.end("TaskSphere Backend Running Successfully!");
        }

        // GLOBAL SEARCH
        if (req.method === "GET" && pathname === "/api/search") {
            const searchTerm = parsedUrl.query.q || "";
            return globalSearch(req, res, searchTerm);
        }

        // REGISTER
        if (req.method === "POST" && pathname === "/api/register") {
            return registerUser(req, res, data);
        }

        // LOGIN
        if (req.method === "POST" && pathname === "/api/login") {
            return loginUser(req, res, data);
        }

        // GET PROFILE
        if (req.method === "GET" && /^\/api\/profile\/\d+$/.test(pathname)) {
            const userId = pathname.split("/")[3];
            return getUserProfile(req, res, userId);
        }

        // UPDATE PROFILE
        if (req.method === "PUT" && /^\/api\/profile\/\d+$/.test(pathname)) {
            const userId = pathname.split("/")[3];
            return updateUserProfile(req, res, userId, data);
        }

        // CHANGE PASSWORD
        if (req.method === "PUT" && /^\/api\/change-password\/\d+$/.test(pathname)) {
            const userId = pathname.split("/")[3];
            return changePassword(req, res, userId, data);
        }

        // ADMIN ANALYTICS
        if (req.method === "GET" && /^\/api\/admin\/analytics\/\d+$/.test(pathname)) {
            const adminId = pathname.split("/")[4];
            return getAdminAnalytics(req, res, adminId);
        }

        // ADMIN ACTIVITY LOGS
        if (req.method === "GET" && /^\/api\/admin\/activity-logs\/\d+$/.test(pathname)) {
            const adminId = pathname.split("/")[4];
            return getActivityLogs(req, res, adminId);
        }

        // ADMIN TASK ACTIVITY LOGS
        if (req.method === "GET" && /^\/api\/admin\/task-activity-logs\/\d+$/.test(pathname)) {
            const adminId = pathname.split("/")[4];
            return getTaskActivityLogs(req, res, adminId);
        }

        // ADMIN GET ALL USERS
        if (req.method === "GET" && /^\/api\/admin\/users\/\d+$/.test(pathname)) {
            const adminId = pathname.split("/")[4];
            return getAllUsers(req, res, adminId);
        }

        // ADMIN UPDATE USER ROLE
        if (req.method === "PUT" && /^\/api\/admin\/users\/\d+\/role\/\d+$/.test(pathname)) {
            const parts = pathname.split("/");
            return updateUserRole(req, res, parts[6], parts[4], data);
        }

        // ADMIN DEACTIVATE USER
        if (req.method === "PUT" && /^\/api\/admin\/users\/deactivate\/\d+\/\d+$/.test(pathname)) {
            const parts = pathname.split("/");
            return deactivateUser(req, res, parts[5], parts[6]);
        }

        // ADMIN DELETE USER
        if (req.method === "DELETE" && /^\/api\/admin\/users\/\d+\/\d+$/.test(pathname)) {
            const parts = pathname.split("/");
            return deleteUser(req, res, parts[4], parts[5]);
        }

        // ADMIN REACTIVATE USER
        if (req.method === "PUT" && /^\/api\/admin\/users\/reactivate\/\d+\/\d+$/.test(pathname)) {
            const parts = pathname.split("/");
            return reactivateUser(req, res, parts[5], parts[6]);
        }

        // TEAM PERFORMANCE
        if (req.method === "GET" && pathname === "/api/team-performance") {
            return getTeamPerformance(req, res);
        }

        // EMPLOYEE PERFORMANCE
        if (req.method === "GET" && pathname === "/api/employee-performance") {
            return getEmployeePerformance(req, res);
        }

        // CREATE TEAM
        if (req.method === "POST" && pathname === "/api/teams") {
            return createTeam(req, res, data);
        }

        // GET ALL TEAMS
        if (req.method === "GET" && pathname === "/api/teams") {
            return getTeams(req, res);
        }

        // ADD TEAM MEMBER
        if (req.method === "POST" && pathname === "/api/teams/members") {
            return addTeamMember(req, res, data);
        }

        // GET TEAM MEMBERS
        if (req.method === "GET" && /^\/api\/teams\/\d+\/members$/.test(pathname)) {
            const teamId = pathname.split("/")[3];
            return getTeamMembers(req, res, teamId);
        }

        // REMOVE TEAM MEMBER
        if (req.method === "DELETE" && /^\/api\/teams\/\d+\/members\/\d+$/.test(pathname)) {
            const parts = pathname.split("/");
            const teamId = parts[3];
            const userId = parts[5];
            return removeTeamMember(req, res, teamId, userId);
        }

        // SEND TEAM CHAT MESSAGE
        if (req.method === "POST" && pathname === "/api/chat/messages") {
            return sendMessage(req, res, data);
        }

        // GET TEAM CHAT MESSAGES
        if (req.method === "GET" && /^\/api\/chat\/messages\/\d+$/.test(pathname)) {
            const teamId = pathname.split("/")[4];
            return getTeamMessages(req, res, teamId);
        }

        // CREATE PROJECT
        if (req.method === "POST" && pathname === "/api/projects") {
            return createProject(req, res, data);
        }

        // GET PROJECTS
        if (req.method === "GET" && pathname === "/api/projects") {
            return getProjects(req, res);
        }

        // UPDATE PROJECT
        if (req.method === "PUT" && /^\/api\/projects\/\d+$/.test(pathname)) {
            const projectId = pathname.split("/")[3];
            return updateProject(req, res, projectId, data);
        }

        // DELETE PROJECT
        if (req.method === "DELETE" && /^\/api\/projects\/\d+$/.test(pathname)) {
            const projectId = pathname.split("/")[3];
            return deleteProject(req, res, projectId);
        }

        // PROJECT PROGRESS
        if (req.method === "GET" && pathname === "/api/project-progress") {
            return getProjectProgress(req, res);
        }

        // GET EMPLOYEES
        if (req.method === "GET" && pathname === "/api/employees") {
            return getEmployees(req, res);
        }

        // CREATE TASK
        if (req.method === "POST" && pathname === "/api/tasks") {
            return createTask(req, res, data);
        }

        // GET TASKS
        if (req.method === "GET" && pathname === "/api/tasks") {
            return getTasks(req, res);
        }

        // RECYCLE BIN - GET DELETED TASKS
        if (req.method === "GET" && pathname === "/api/recycle-bin") {
            return getDeletedTasks(req, res);
        }

        // RECYCLE BIN - RESTORE TASK
        if (
            req.method === "PUT" &&
            /^\/api\/recycle-bin\/\d+\/restore$/.test(pathname)
        ) {
            const taskId = pathname.split("/")[3];
            const userId = parsedUrl.query.userId;

            return restoreTask(req, res, taskId, userId);
        }

        // RECYCLE BIN - PERMANENTLY DELETE TASK
        if (
            req.method === "DELETE" &&
            /^\/api\/recycle-bin\/\d+$/.test(pathname)
        ) {
            const taskId = pathname.split("/")[3];
            const userId = parsedUrl.query.userId;

            return permanentlyDeleteTask(req, res, taskId, userId);
        }

        // ADD TASK DEPENDENCY
        if (req.method === "POST" && pathname === "/api/task-dependencies") {
            return addTaskDependency(req, res, data);
        }

        // GET TASK DEPENDENCIES
        if (
            req.method === "GET" &&
            /^\/api\/tasks\/\d+\/dependencies$/.test(pathname)
        ) {
            const taskId = pathname.split("/")[3];
            return getTaskDependencies(req, res, taskId);
        }

        // REMOVE TASK DEPENDENCY
        if (
            req.method === "DELETE" &&
            /^\/api\/tasks\/\d+\/dependencies\/\d+$/.test(pathname)
        ) {
            const parts = pathname.split("/");
            const taskId = parts[3];
            const dependsOnTaskId = parts[5];

            return removeTaskDependency(
                req,
                res,
                taskId,
                dependsOnTaskId
            );
        }

        // UPDATE TASK DETAILS
        if (req.method === "PUT" && /^\/api\/tasks\/details\/\d+$/.test(pathname)) {
            const taskId = pathname.split("/")[4];
            return updateTask(req, res, taskId, data);
        }

        // UPDATE TASK STATUS
        if (req.method === "PUT" && /^\/api\/tasks\/\d+$/.test(pathname)) {
            const taskId = pathname.split("/")[3];
            return updateTaskStatus(req, res, taskId, data);
        }

        // DELETE TASK - MOVE TO RECYCLE BIN
        if (req.method === "DELETE" && /^\/api\/tasks\/\d+$/.test(pathname)) {
            const taskId = pathname.split("/")[3];
            return deleteTask(req, res, taskId, data.user_id);
        }

        // ADD COMMENT
        if (req.method === "POST" && pathname === "/api/comments") {
            return addComment(req, res, data);
        }

        // GET COMMENTS
        if (req.method === "GET" && /^\/api\/comments\/\d+$/.test(pathname)) {
            const taskId = pathname.split("/")[3];
            return getComments(req, res, taskId);
        }

        // DASHBOARD STATISTICS
        if (req.method === "GET" && pathname === "/api/dashboard/stats") {
            return getDashboardStats(req, res);
        }

        // GET NOTIFICATIONS
        if (req.method === "GET" && /^\/api\/notifications\/\d+$/.test(pathname)) {
            const userId = pathname.split("/")[3];
            return getNotifications(req, res, userId);
        }

        // MARK ALL NOTIFICATIONS AS READ
        if (req.method === "PUT" && /^\/api\/notifications\/read-all\/\d+$/.test(pathname)) {
            const userId = pathname.split("/")[4];
            return markAllNotificationsRead(req, res, userId);
        }

        // MARK ONE NOTIFICATION AS READ
        if (req.method === "PUT" && /^\/api\/notifications\/read\/\d+\/\d+$/.test(pathname)) {
            const parts = pathname.split("/");
            return markNotificationRead(req, res, parts[4], parts[5]);
        }

        // UNKNOWN ROUTE
        res.writeHead(404, {
            "Content-Type": "application/json"
        });

        return res.end(JSON.stringify({
            message: "Route Not Found"
        }));
    });
});

// START SERVER
server.listen(PORT, () => {
    console.log(`TaskSphere backend running on port ${PORT}`);

    // RUN REMINDERS ON SERVER START
    generateTaskDeadlineReminders();

    // RUN REMINDERS EVERY ONE HOUR
    setInterval(() => {
        generateTaskDeadlineReminders();
    }, 60 * 60 * 1000);

    console.log("Task deadline reminder scheduler started.");
});
