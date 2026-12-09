
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/RecycleBin.css";

interface DeletedTask {
    id: number;
    title: string;
    description?: string;
    status: string;
    priority: string;
    due_date?: string;
    project_name?: string;
    assigned_employee?: string;
}

const API = "http://localhost:5002/api";

function RecycleBin() {
    const navigate = useNavigate();

    const [tasks, setTasks] = useState<DeletedTask[]>([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const userId = localStorage.getItem("userId");

    const fetchDeletedTasks = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(`${API}/recycle-bin`);

            if (!response.ok) {
                throw new Error("Failed to load deleted tasks");
            }

            const result = await response.json();
            setTasks(Array.isArray(result) ? result : []);
        } catch (err) {
            console.error("Recycle Bin error:", err);
            setError("Unable to load deleted tasks. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDeletedTasks();
    }, []);

    const restoreTask = async (taskId: number) => {
        try {
            setMessage("");
            setError("");

            const response = await fetch(
                `${API}/recycle-bin/${taskId}/restore?userId=${userId}`,
                {
                    method: "PUT"
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to restore task");
            }

            setMessage("Task restored successfully!");
            await fetchDeletedTasks();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to restore task"
            );
        }
    };

    const permanentlyDeleteTask = async (taskId: number) => {
        const confirmed = window.confirm(
            "Are you sure you want to permanently delete this task? This action cannot be undone."
        );

        if (!confirmed) return;

        try {
            setMessage("");
            setError("");

            const response = await fetch(
                `${API}/recycle-bin/${taskId}?userId=${userId}`,
                {
                    method: "DELETE"
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to permanently delete task"
                );
            }

            setMessage("Task permanently deleted!");
            await fetchDeletedTasks();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to permanently delete task"
            );
        }
    };

    return (
        <div className="recycle-bin-page">

            <div className="recycle-bin-header">
                <div>
                    <h1>Recycle Bin</h1>
                    <p>View, restore, or permanently delete removed tasks.</p>
                </div>

                <button
                    className="recycle-back-btn"
                    onClick={() => navigate("/dashboard")}
                >
                    Back to Dashboard
                </button>
            </div>

            <div className="recycle-summary">
                <h3>Deleted Tasks</h3>
                <span>{tasks.length}</span>
            </div>

            {message && (
                <div className="recycle-success">
                    {message}
                </div>
            )}

            {error && (
                <div className="recycle-error">
                    {error}
                </div>
            )}

            {loading ? (
                <p className="recycle-info">Loading deleted tasks...</p>
            ) : tasks.length === 0 ? (
                <div className="recycle-empty">
                    <h2>Recycle Bin is Empty</h2>
                    <p>Deleted tasks will appear here.</p>
                </div>
            ) : (
                <div className="recycle-task-list">

                    {tasks.map(task => (
                        <div className="recycle-task-card" key={task.id}>

                            <div className="recycle-task-details">
                                <h3>{task.title}</h3>

                                <p>
                                    {task.description || "No description available"}
                                </p>

                                <div className="recycle-task-meta">
                                    <span>
                                        <strong>Project:</strong>{" "}
                                        {task.project_name || "No project"}
                                    </span>

                                    <span>
                                        <strong>Assigned to:</strong>{" "}
                                        {task.assigned_employee || "Not assigned"}
                                    </span>

                                    <span>
                                        <strong>Status:</strong>{" "}
                                        {task.status}
                                    </span>

                                    <span>
                                        <strong>Priority:</strong>{" "}
                                        {task.priority}
                                    </span>

                                    <span>
                                        <strong>Due date:</strong>{" "}
                                        {task.due_date
                                            ? new Date(task.due_date).toLocaleDateString()
                                            : "No deadline"}
                                    </span>
                                </div>
                            </div>

                            <div className="recycle-task-actions">
                                <button
                                    className="recycle-restore-btn"
                                    onClick={() => restoreTask(task.id)}
                                >
                                    Restore
                                </button>

                                <button
                                    className="recycle-delete-btn"
                                    onClick={() => permanentlyDeleteTask(task.id)}
                                >
                                    Delete Permanently
                                </button>
                            </div>

                        </div>
                    ))}

                </div>
            )}

        </div>
    );
}

export default RecycleBin;
