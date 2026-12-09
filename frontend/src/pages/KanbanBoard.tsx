
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/KanbanBoard.css";

interface Task {
    id: number;
    title: string;
    description: string;
    status: string;
    priority: string;
    due_date: string | null;
    project_name?: string;
    assigned_employee?: string;
}

function KanbanBoard() {
    const navigate = useNavigate();

    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);

    useEffect(() => {
        fetchTasks();
    }, []);

    async function fetchTasks() {
        try {
            setLoading(true);

            const response = await fetch("http://localhost:5002/api/tasks");

            if (!response.ok) {
                throw new Error("Unable to load tasks");
            }

            const data = await response.json();

            const taskList = Array.isArray(data)
                ? data
                : data.tasks || [];

            setTasks(taskList);
            setError("");
        } catch (err) {
            setError("Unable to load tasks. Check your backend.");
        } finally {
            setLoading(false);
        }
    }

    async function updateTaskStatus(taskId: number, newStatus: string) {
        const oldTask = tasks.find(task => task.id === taskId);

        if (!oldTask || oldTask.status === newStatus) {
            return;
        }

        setMessage("");
        setError("");

        try {
            const response = await fetch(
                `http://localhost:5002/api/tasks/${taskId}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        status: newStatus
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to update task status");
            }

            setTasks(previousTasks =>
                previousTasks.map(task =>
                    task.id === taskId
                        ? { ...task, status: newStatus }
                        : task
                )
            );

            setMessage("Task status updated successfully!");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to update task status"
            );

            await fetchTasks();
        }
    }

    function handleDragStart(taskId: number) {
        setDraggedTaskId(taskId);
    }

    function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
        event.preventDefault();
    }

    function handleDrop(event: React.DragEvent<HTMLDivElement>, status: string) {
        event.preventDefault();

        if (draggedTaskId !== null) {
            updateTaskStatus(draggedTaskId, status);
        }

        setDraggedTaskId(null);
    }

    function renderTaskCard(task: Task) {
        return (
            <div
                className="kanban-task-card"
                key={task.id}
                draggable
                onDragStart={() => handleDragStart(task.id)}
                onDragEnd={() => setDraggedTaskId(null)}
            >
                <h3>{task.title}</h3>

                <p className="kanban-description">
                    {task.description || "No description"}
                </p>

                <div className="kanban-task-details">
                    <span className={`kanban-priority ${task.priority?.toLowerCase()}`}>
                        {task.priority}
                    </span>

                    {task.due_date && (
                        <span className="kanban-due-date">
                            Due: {String(task.due_date).slice(0, 10)}
                        </span>
                    )}
                </div>

                {task.project_name && (
                    <p className="kanban-project">
                        Project: {task.project_name}
                    </p>
                )}

                {task.assigned_employee && (
                    <p className="kanban-assignee">
                        Assigned: {task.assigned_employee}
                    </p>
                )}
            </div>
        );
    }

    const columns = [
        { status: "TODO", title: "To Do" },
        { status: "IN_PROGRESS", title: "In Progress" },
        { status: "DONE", title: "Completed" }
    ];

    return (
        <div className="kanban-page">

            <div className="kanban-header">
                <div>
                    <h1>Kanban Board</h1>
                    <p>Drag and drop tasks to update their status.</p>
                </div>

                <div className="kanban-header-buttons">
                    <button onClick={fetchTasks}>
                        Refresh
                    </button>

                    <button onClick={() => navigate("/dashboard")}>
                        Dashboard
                    </button>
                </div>
            </div>

            {message && (
                <div className="kanban-success">
                    {message}
                </div>
            )}

            {error && (
                <div className="kanban-error">
                    {error}
                </div>
            )}

            {loading ? (
                <p>Loading tasks...</p>
            ) : (
                <div className="kanban-columns">

                    {columns.map(column => {
                        const columnTasks = tasks.filter(
                            task => task.status === column.status
                        );

                        return (
                            <div
                                className={`kanban-column ${column.status.toLowerCase()}`}
                                key={column.status}
                                onDragOver={handleDragOver}
                                onDrop={event =>
                                    handleDrop(event, column.status)
                                }
                            >
                                <div className="kanban-column-header">
                                    <h2>{column.title}</h2>
                                    <span>{columnTasks.length}</span>
                                </div>

                                <div className="kanban-task-list">
                                    {columnTasks.length === 0 ? (
                                        <p className="kanban-empty">
                                            Drop tasks here
                                        </p>
                                    ) : (
                                        columnTasks.map(renderTaskCard)
                                    )}
                                </div>
                            </div>
                        );
                    })}

                </div>
            )}

        </div>
    );
}

export default KanbanBoard;
