
import { useEffect, useState, type FormEvent } from "react";
import "../styles/Tasks.css";

const API = "http://localhost:5002/api";
const CURRENT_USER_ID = Number(localStorage.getItem("userId"));
const TASKS_PER_PAGE = 6;

interface Project {
    id: number;
    name: string;
    team_id: number | null;
    team_name: string | null;
}

interface Employee {
    id: number;
    name: string;
    email: string;
    role: string;
}

interface Task {
    id: number;
    title: string;
    description: string | null;
    project_id: number;
    assigned_to: number | null;
    priority: string;
    status: string;
    due_date: string | null;
    project_name: string;
    assigned_employee: string | null;
}

interface Comment {
    id: number;
    task_id: number;
    user_id: number;
    message: string;
    user_name: string;
    created_at: string;
}

function isOverdue(task: Task): boolean {
    if (!task.due_date || task.status === "DONE") return false;

    const dueDate = new Date(task.due_date);
    const today = new Date();

    dueDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    return dueDate.getTime() < today.getTime();
}

function Tasks() {
    const [projects, setProjects] = useState<Project[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [tasks, setTasks] = useState<Task[]>([]);

    const [comments, setComments] = useState<Record<number, Comment[]>>({});
    const [commentInputs, setCommentInputs] = useState<Record<number, string>>({});
    const [message, setMessage] = useState("");

    const [viewingTask, setViewingTask] = useState<Task | null>(null);

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [projectId, setProjectId] = useState("");
    const [employeeId, setEmployeeId] = useState("");
    const [priority, setPriority] = useState("MEDIUM");
    const [dueDate, setDueDate] = useState("");

    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [priorityFilter, setPriorityFilter] = useState("ALL");
    const [sortBy, setSortBy] = useState("NEWEST");
    const [teamFilter, setTeamFilter] = useState("ALL");

    const [currentPage, setCurrentPage] = useState(1);

    const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
    const [editTitle, setEditTitle] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [editProjectId, setEditProjectId] = useState("");
    const [editEmployeeId, setEditEmployeeId] = useState("");
    const [editPriority, setEditPriority] = useState("MEDIUM");
    const [editDueDate, setEditDueDate] = useState("");

    useEffect(() => {
        fetchProjects();
        fetchEmployees();
        fetchTasks();
    }, []);

    // FETCH PROJECTS
    async function fetchProjects() {
        try {
            const response = await fetch(`${API}/projects`);
            const data = await response.json();

            if (Array.isArray(data)) setProjects(data);
        } catch (error) {
            console.error("Error fetching projects:", error);
        }
    }

    // FETCH EMPLOYEES
    async function fetchEmployees() {
        try {
            const response = await fetch(`${API}/employees`);
            const data = await response.json();

            if (Array.isArray(data)) setEmployees(data);
        } catch (error) {
            console.error("Error fetching employees:", error);
        }
    }

    // FETCH TASKS
    async function fetchTasks() {
        try {
            const response = await fetch(`${API}/tasks`);
            const data = await response.json();

            if (Array.isArray(data)) {
                setTasks(data);
                setCurrentPage(1);
                data.forEach((task: Task) => fetchComments(task.id));
            }
        } catch (error) {
            console.error("Error fetching tasks:", error);
        }
    }

    // FETCH COMMENTS
    async function fetchComments(taskId: number) {
        try {
            const response = await fetch(`${API}/comments/${taskId}`);
            const data = await response.json();

            if (Array.isArray(data)) {
                setComments(previous => ({
                    ...previous,
                    [taskId]: data
                }));
            }
        } catch (error) {
            console.error("Error fetching comments:", error);
        }
    }

    // CREATE TASK
    async function createTask(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!title.trim() || !projectId) {
            setMessage("Please enter task title and select a project.");
            return;
        }

        try {
            const response = await fetch(`${API}/tasks`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title,
                    description,
                    project_id: Number(projectId),
                    assigned_to: employeeId ? Number(employeeId) : null,
                    priority,
                    due_date: dueDate || null,
                    user_id: CURRENT_USER_ID
                })
            });

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Unable to create task.");
                return;
            }

            setMessage("Task created successfully!");
            setTitle("");
            setDescription("");
            setProjectId("");
            setEmployeeId("");
            setPriority("MEDIUM");
            setDueDate("");

            fetchTasks();
        } catch (error) {
            console.error(error);
            setMessage("Server connection failed.");
        }
    }

    // UPDATE TASK STATUS
    async function updateTaskStatus(taskId: number, status: string) {
        try {
            const response = await fetch(`${API}/tasks/${taskId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    status,
                    user_id: CURRENT_USER_ID
                })
            });

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Unable to update task status.");
                return;
            }

            setMessage("Task status updated.");
            fetchTasks();
        } catch (error) {
            console.error(error);
            setMessage("Server connection failed.");
        }
    }

    // DELETE TASK
    async function deleteTask(taskId: number) {
        if (!window.confirm("Are you sure you want to delete this task?")) {
            return;
        }

        try {
            const response = await fetch(`${API}/tasks/${taskId}`, {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user_id: CURRENT_USER_ID
                })
            });

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Unable to delete task.");
                return;
            }

            setMessage("Task deleted successfully.");
            fetchTasks();
        } catch (error) {
            console.error(error);
            setMessage("Server connection failed.");
        }
    }

    // START EDITING
    function startEditing(task: Task) {
        setEditingTaskId(task.id);
        setEditTitle(task.title);
        setEditDescription(task.description || "");
        setEditProjectId(String(task.project_id));
        setEditEmployeeId(task.assigned_to ? String(task.assigned_to) : "");
        setEditPriority(task.priority);
        setEditDueDate(task.due_date ? task.due_date.substring(0, 10) : "");
    }

    // CANCEL EDITING
    function cancelEditing() {
        setEditingTaskId(null);
        setEditTitle("");
        setEditDescription("");
        setEditProjectId("");
        setEditEmployeeId("");
        setEditPriority("MEDIUM");
        setEditDueDate("");
    }

    // SAVE TASK EDIT
    async function saveTaskEdit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (editingTaskId === null) return;

        try {
            const response = await fetch(
                `${API}/tasks/details/${editingTaskId}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        title: editTitle,
                        description: editDescription,
                        project_id: Number(editProjectId),
                        assigned_to: editEmployeeId
                            ? Number(editEmployeeId)
                            : null,
                        priority: editPriority,
                        due_date: editDueDate || null,
                        user_id: CURRENT_USER_ID
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Unable to update task.");
                return;
            }

            setMessage("Task updated successfully.");
            cancelEditing();
            fetchTasks();
        } catch (error) {
            console.error(error);
            setMessage("Server connection failed.");
        }
    }

    // ADD COMMENT
    async function addComment(taskId: number) {
        const comment = commentInputs[taskId]?.trim();

        if (!comment) {
            setMessage("Please enter a comment.");
            return;
        }

        try {
            const response = await fetch(`${API}/comments`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    task_id: taskId,
                    user_id: CURRENT_USER_ID,
                    message: comment
                })
            });

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || "Unable to add comment.");
                return;
            }

            setCommentInputs(previous => ({
                ...previous,
                [taskId]: ""
            }));

            setMessage("Comment added successfully.");
            fetchComments(taskId);
        } catch (error) {
            console.error(error);
            setMessage("Server connection failed.");
        }
    }

    // EXPORT TASKS TO CSV
    function exportTasksToCSV() {
        if (tasks.length === 0) {
            setMessage("No tasks available to export.");
            return;
        }

        const headers = [
            "Task ID",
            "Title",
            "Description",
            "Project",
            "Team",
            "Assigned Employee",
            "Priority",
            "Status",
            "Due Date"
        ];

        const rows = tasks.map(task => {
            const project = projects.find(
                item => item.id === Number(task.project_id)
            );

            return [
                task.id,
                task.title,
                task.description || "",
                task.project_name,
                project?.team_name || "No Team Assigned",
                task.assigned_employee || "Unassigned",
                task.priority,
                task.status,
                task.due_date ? task.due_date.substring(0, 10) : ""
            ];
        });

        const csvContent = [headers, ...rows]
            .map(row =>
                row.map(value =>
                    `"${String(value).replace(/"/g, '""')}"`
                ).join(",")
            )
            .join("\n");

        const blob = new Blob(
            ["\uFEFF" + csvContent],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "TaskSphere_Tasks.csv";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        setMessage("Tasks exported successfully!");
    }

    // FILTER TASKS INCLUDING TEAM
    const filteredTasks = tasks.filter(task => {
        const taskProject = projects.find(
            project => project.id === Number(task.project_id)
        );

        const search = searchTerm.toLowerCase().trim();

        const matchesSearch =
            task.title.toLowerCase().includes(search) ||
            (task.project_name || "").toLowerCase().includes(search) ||
            (task.assigned_employee || "").toLowerCase().includes(search);

        const matchesStatus =
            statusFilter === "ALL" || task.status === statusFilter;

        const matchesPriority =
            priorityFilter === "ALL" || task.priority === priorityFilter;

        const matchesTeam =
            teamFilter === "ALL" ||
            (teamFilter === "NONE" && !taskProject?.team_id) ||
            String(taskProject?.team_id) === teamFilter;

        return matchesSearch && matchesStatus && matchesPriority && matchesTeam;
    });

    // SORT TASKS
    const sortedTasks = [...filteredTasks].sort((a, b) => {
        if (sortBy === "NEWEST") return b.id - a.id;
        if (sortBy === "OLDEST") return a.id - b.id;

        if (sortBy === "DUE_DATE") {
            if (!a.due_date) return 1;
            if (!b.due_date) return -1;

            return new Date(a.due_date).getTime() -
                new Date(b.due_date).getTime();
        }

        if (sortBy === "PRIORITY") {
            const priorityOrder: Record<string, number> = {
                HIGH: 1,
                MEDIUM: 2,
                LOW: 3
            };

            return priorityOrder[a.priority] - priorityOrder[b.priority];
        }

        return 0;
    });

    // PAGINATION CALCULATIONS
    const totalPages = Math.max(
        1,
        Math.ceil(sortedTasks.length / TASKS_PER_PAGE)
    );

    const startIndex = (currentPage - 1) * TASKS_PER_PAGE;

    const paginatedTasks = sortedTasks.slice(
        startIndex,
        startIndex + TASKS_PER_PAGE
    );

    // KEEP PAGE NUMBER VALID WHEN FILTERS CHANGE
    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    // TASK STATISTICS
    const totalTasks = tasks.length;
    const todoTasks = tasks.filter(task => task.status === "TODO").length;
    const inProgressTasks = tasks.filter(task => task.status === "IN_PROGRESS").length;
    const completedTasks = tasks.filter(task => task.status === "DONE").length;
    const highPriorityTasks = tasks.filter(task => task.priority === "HIGH").length;
    const overdueTasks = tasks.filter(isOverdue).length;

    // TASK PROGRESS
    const progressPercentage = totalTasks === 0
        ? 0
        : Math.round((completedTasks / totalTasks) * 100);

    const pendingTasks = totalTasks - completedTasks;

    // CLEAR FILTERS
    function clearFilters() {
        setSearchTerm("");
        setStatusFilter("ALL");
        setPriorityFilter("ALL");
        setSortBy("NEWEST");
        setTeamFilter("ALL");
        setCurrentPage(1);
    }

    // CHANGE PAGE
    function changePage(page: number) {
        if (page < 1 || page > totalPages) return;

        setCurrentPage(page);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    return (
        <div className="tasks-container">

            <h1>Task Management</h1>

            <button
                type="button"
                className="export-button"
                onClick={exportTasksToCSV}
            >
                Export Tasks to CSV
            </button>

            {message && (
                <div className="task-message">{message}</div>
            )}

            {/* TASK STATISTICS */}
            <div className="task-statistics">
                <div className="stat-card">
                    <h3>Total Tasks</h3>
                    <p>{totalTasks}</p>
                </div>

                <div className="stat-card">
                    <h3>To Do</h3>
                    <p>{todoTasks}</p>
                </div>

                <div className="stat-card">
                    <h3>In Progress</h3>
                    <p>{inProgressTasks}</p>
                </div>

                <div className="stat-card">
                    <h3>Completed</h3>
                    <p>{completedTasks}</p>
                </div>

                <div className="stat-card">
                    <h3>High Priority</h3>
                    <p>{highPriorityTasks}</p>
                </div>

                <div className="stat-card overdue-stat">
                    <h3>Overdue Tasks</h3>
                    <p>{overdueTasks}</p>
                </div>
            </div>

            {/* TASK PROGRESS */}
            <div className="task-progress-container">
                <div className="progress-heading">
                    <h2>Overall Task Progress</h2>
                    <span>{progressPercentage}% Completed</span>
                </div>

                <div
                    className="progress-bar"
                    role="progressbar"
                    aria-valuenow={progressPercentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                >
                    <div
                        className="progress-fill"
                        style={{ width: `${progressPercentage}%` }}
                    />
                </div>

                <div className="progress-details">
                    <p>Completed: {completedTasks}</p>
                    <p>Pending: {pendingTasks}</p>
                </div>
            </div>

            {/* CREATE TASK */}
            <div className="task-form-container">
                <h2>Create New Task</h2>

                <form onSubmit={createTask}>
                    <input
                        type="text"
                        placeholder="Task Title"
                        value={title}
                        onChange={event => setTitle(event.target.value)}
                        required
                    />

                    <textarea
                        placeholder="Task Description"
                        value={description}
                        onChange={event => setDescription(event.target.value)}
                    />

                    <select
                        value={projectId}
                        onChange={event => setProjectId(event.target.value)}
                        required
                    >
                        <option value="">Select Project</option>
                        {projects.map(project => (
                            <option key={project.id} value={project.id}>
                                {project.name}
                            </option>
                        ))}
                    </select>

                    <select
                        value={employeeId}
                        onChange={event => setEmployeeId(event.target.value)}
                    >
                        <option value="">Assign Employee (Optional)</option>
                        {employees.map(employee => (
                            <option key={employee.id} value={employee.id}>
                                {employee.name}
                            </option>
                        ))}
                    </select>

                    <select
                        value={priority}
                        onChange={event => setPriority(event.target.value)}
                    >
                        <option value="LOW">Low Priority</option>
                        <option value="MEDIUM">Medium Priority</option>
                        <option value="HIGH">High Priority</option>
                    </select>

                    <label>Due Date</label>
                    <input
                        type="date"
                        value={dueDate}
                        onChange={event => setDueDate(event.target.value)}
                    />

                    <button type="submit">Create Task</button>
                </form>
            </div>

            {/* SEARCH AND FILTER */}
            <div className="task-filters">

                <input
                    type="text"
                    placeholder="Search tasks..."
                    value={searchTerm}
                    onChange={event => {
                        setSearchTerm(event.target.value);
                        setCurrentPage(1);
                    }}
                />

                {/* TEAM FILTER */}
                <select
                    value={teamFilter}
                    onChange={event => {
                        setTeamFilter(event.target.value);
                        setCurrentPage(1);
                    }}
                >
                    <option value="ALL">All Teams</option>
                    <option value="NONE">Projects Without a Team</option>

                    {Array.from(
                        new Map(
                            projects
                                .filter(
                                    (project): project is Project & {
                                        team_id: number;
                                        team_name: string;
                                    } =>
                                        project.team_id !== null &&
                                        project.team_name !== null
                                )
                                .map(project => [
                                    project.team_id,
                                    project.team_name
                                ] as [number, string])
                        ).entries()
                    ).map(([id, teamName]) => (
                        <option key={id} value={id}>
                            {teamName}
                        </option>
                    ))}
                </select>

                <select
                    value={statusFilter}
                    onChange={event => {
                        setStatusFilter(event.target.value);
                        setCurrentPage(1);
                    }}
                >
                    <option value="ALL">All Status</option>
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="DONE">Completed</option>
                </select>

                <select
                    value={priorityFilter}
                    onChange={event => {
                        setPriorityFilter(event.target.value);
                        setCurrentPage(1);
                    }}
                >
                    <option value="ALL">All Priorities</option>
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                </select>

                <select
                    value={sortBy}
                    onChange={event => {
                        setSortBy(event.target.value);
                        setCurrentPage(1);
                    }}
                >
                    <option value="NEWEST">Newest First</option>
                    <option value="OLDEST">Oldest First</option>
                    <option value="DUE_DATE">Due Date</option>
                    <option value="PRIORITY">Priority</option>
                </select>

                <button type="button" onClick={clearFilters}>
                    Clear Filters
                </button>
            </div>

            {/* TASK LIST */}
            <div className="task-list-container">
                <h2>All Tasks ({sortedTasks.length})</h2>

                {sortedTasks.length === 0 ? (
                    <p>No tasks found.</p>
                ) : (
                    <>
                        <p className="pagination-info">
                            Showing {startIndex + 1} -{" "}
                            {Math.min(startIndex + TASKS_PER_PAGE, sortedTasks.length)}{" "}
                            of {sortedTasks.length} tasks
                        </p>

                        <div className="tasks-grid">
                            {paginatedTasks.map(task => (
                                <div
                                    className={`task-card ${
                                        isOverdue(task) ? "overdue-task" : ""
                                    }`}
                                    key={task.id}
                                >
                                    {editingTaskId === task.id ? (
                                        <form
                                            className="task-edit-form"
                                            onSubmit={saveTaskEdit}
                                        >
                                            <h3>Edit Task</h3>

                                            <input
                                                type="text"
                                                value={editTitle}
                                                onChange={event => setEditTitle(event.target.value)}
                                                placeholder="Task Title"
                                                required
                                            />

                                            <textarea
                                                value={editDescription}
                                                onChange={event => setEditDescription(event.target.value)}
                                                placeholder="Description"
                                            />

                                            <select
                                                value={editProjectId}
                                                onChange={event => setEditProjectId(event.target.value)}
                                                required
                                            >
                                                <option value="">Select Project</option>
                                                {projects.map(project => (
                                                    <option key={project.id} value={project.id}>
                                                        {project.name}
                                                    </option>
                                                ))}
                                            </select>

                                            <select
                                                value={editEmployeeId}
                                                onChange={event => setEditEmployeeId(event.target.value)}
                                            >
                                                <option value="">Unassigned</option>
                                                {employees.map(employee => (
                                                    <option key={employee.id} value={employee.id}>
                                                        {employee.name}
                                                    </option>
                                                ))}
                                            </select>

                                            <select
                                                value={editPriority}
                                                onChange={event => setEditPriority(event.target.value)}
                                            >
                                                <option value="LOW">Low</option>
                                                <option value="MEDIUM">Medium</option>
                                                <option value="HIGH">High</option>
                                            </select>

                                            <label>Due Date</label>
                                            <input
                                                type="date"
                                                value={editDueDate}
                                                onChange={event => setEditDueDate(event.target.value)}
                                            />

                                            <div className="task-actions">
                                                <button type="submit">Save Changes</button>
                                                <button type="button" onClick={cancelEditing}>
                                                    Cancel
                                                </button>
                                            </div>
                                        </form>
                                    ) : (
                                        <>
                                            <h3>{task.title}</h3>

                                            <p>{task.description || "No description"}</p>

                                            <p>
                                                <strong>Project:</strong> {task.project_name}
                                            </p>

                                            <p>
                                                <strong>Team:</strong>{" "}
                                                {projects.find(
                                                    project => project.id === Number(task.project_id)
                                                )?.team_name || "No Team Assigned"}
                                            </p>

                                            <p>
                                                <strong>Assigned To:</strong>{" "}
                                                {task.assigned_employee || "Unassigned"}
                                            </p>

                                            <p>
                                                <strong>Priority:</strong> {task.priority}
                                            </p>

                                            <p>
                                                <strong>Due Date:</strong>{" "}
                                                {task.due_date
                                                    ? task.due_date.substring(0, 10)
                                                    : "Not set"}
                                            </p>

                                            {isOverdue(task) && (
                                                <p className="overdue-label">
                                                    ⚠ Overdue Task
                                                </p>
                                            )}

                                            <p><strong>Status:</strong></p>

                                            <select
                                                value={task.status}
                                                onChange={event =>
                                                    updateTaskStatus(task.id, event.target.value)
                                                }
                                            >
                                                <option value="TODO">To Do</option>
                                                <option value="IN_PROGRESS">In Progress</option>
                                                <option value="DONE">Completed</option>
                                            </select>

                                            <div className="task-actions">
                                                <button
                                                    type="button"
                                                    onClick={() => setViewingTask(task)}
                                                >
                                                    View Details
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => startEditing(task)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => deleteTask(task.id)}
                                                >
                                                    Delete
                                                </button>
                                            </div>

                                            {/* COMMENTS */}
                                            <div className="comments-section">
                                                <h4>Comments</h4>

                                                {(comments[task.id] || []).map(comment => (
                                                    <div className="comment-item" key={comment.id}>
                                                        <strong>{comment.user_name}</strong>
                                                        <p>{comment.message}</p>
                                                        <small>
                                                            {new Date(comment.created_at).toLocaleString()}
                                                        </small>
                                                    </div>
                                                ))}

                                                <div className="comment-input">
                                                    <input
                                                        type="text"
                                                        placeholder="Write a comment..."
                                                        value={commentInputs[task.id] || ""}
                                                        onChange={event =>
                                                            setCommentInputs(previous => ({
                                                                ...previous,
                                                                [task.id]: event.target.value
                                                            }))
                                                        }
                                                    />

                                                    <button
                                                        type="button"
                                                        onClick={() => addComment(task.id)}
                                                    >
                                                        Add Comment
                                                    </button>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* PAGINATION BUTTONS */}
                        <div className="pagination-container">
                            <button
                                type="button"
                                className="pagination-button"
                                disabled={currentPage === 1}
                                onClick={() => changePage(currentPage - 1)}
                            >
                                Previous
                            </button>

                            {Array.from(
                                { length: totalPages },
                                (_, index) => index + 1
                            ).map(page => (
                                <button
                                    type="button"
                                    key={page}
                                    className={`pagination-button ${
                                        currentPage === page ? "active-page" : ""
                                    }`}
                                    onClick={() => changePage(page)}
                                >
                                    {page}
                                </button>
                            ))}

                            <button
                                type="button"
                                className="pagination-button"
                                disabled={currentPage === totalPages}
                                onClick={() => changePage(currentPage + 1)}
                            >
                                Next
                            </button>
                        </div>
                    </>
                )}
            </div>

            {/* VIEW DETAILS POPUP */}
            {viewingTask && (
                <div
                    className="task-modal-overlay"
                    onClick={() => setViewingTask(null)}
                >
                    <div
                        className="task-modal"
                        onClick={event => event.stopPropagation()}
                    >
                        <div className="task-modal-header">
                            <h2>Task Details</h2>

                            <button
                                type="button"
                                className="modal-close-button"
                                onClick={() => setViewingTask(null)}
                            >
                                ×
                            </button>
                        </div>

                        <h3>{viewingTask.title}</h3>

                        <p>
                            <strong>Task ID:</strong> {viewingTask.id}
                        </p>

                        <p>
                            <strong>Description:</strong>{" "}
                            {viewingTask.description || "No description"}
                        </p>

                        <p>
                            <strong>Project:</strong> {viewingTask.project_name}
                        </p>

                        <p>
                            <strong>Team:</strong>{" "}
                            {projects.find(
                                project => project.id === Number(viewingTask.project_id)
                            )?.team_name || "No Team Assigned"}
                        </p>

                        <p>
                            <strong>Assigned Employee:</strong>{" "}
                            {viewingTask.assigned_employee || "Unassigned"}
                        </p>

                        <p>
                            <strong>Priority:</strong> {viewingTask.priority}
                        </p>

                        <p>
                            <strong>Status:</strong> {viewingTask.status}
                        </p>

                        <p>
                            <strong>Due Date:</strong>{" "}
                            {viewingTask.due_date
                                ? viewingTask.due_date.substring(0, 10)
                                : "Not set"}
                        </p>

                        {isOverdue(viewingTask) && (
                            <p className="overdue-label">
                                ⚠ This task is overdue
                            </p>
                        )}

                        <h3>Comments</h3>

                        {(comments[viewingTask.id] || []).length === 0 ? (
                            <p>No comments added yet.</p>
                        ) : (
                            (comments[viewingTask.id] || []).map(comment => (
                                <div className="comment-item" key={comment.id}>
                                    <strong>{comment.user_name}</strong>
                                    <p>{comment.message}</p>
                                    <small>
                                        {new Date(comment.created_at).toLocaleString()}
                                    </small>
                                </div>
                            ))
                        )}

                        <button
                            type="button"
                            className="modal-done-button"
                            onClick={() => setViewingTask(null)}
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}

        </div>
    );
}

export default Tasks;
