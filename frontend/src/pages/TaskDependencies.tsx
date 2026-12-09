
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/TaskDependencies.css";

const API = "http://localhost:5002/api";

interface Task {
    id: number;
    title: string;
    status: string;
    priority: string;
    due_date?: string | null;
}

interface Dependency {
    id: number;
    task_id: number;
    depends_on_task_id: number;
    title: string;
    status: string;
    priority: string;
    due_date?: string | null;
}

function TaskDependencies() {
    const navigate = useNavigate();

    const [tasks, setTasks] = useState<Task[]>([]);
    const [dependencies, setDependencies] = useState<Dependency[]>([]);

    const [selectedTask, setSelectedTask] = useState("");
    const [dependencyTask, setDependencyTask] = useState("");

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        fetchTasks();
    }, []);

    useEffect(() => {
        if (selectedTask) {
            fetchDependencies(selectedTask);
        } else {
            setDependencies([]);
        }
    }, [selectedTask]);

    async function fetchTasks() {
        try {
            const response = await fetch(`${API}/tasks`);

            if (!response.ok) {
                throw new Error("Unable to load tasks");
            }

            const data = await response.json();

            const taskList = Array.isArray(data)
                ? data
                : data.tasks || [];

            setTasks(taskList);
        } catch (err) {
            setError("Unable to load tasks. Check your backend.");
        }
    }

    async function fetchDependencies(taskId: string) {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API}/tasks/${taskId}/dependencies`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to load dependencies");
            }

            setDependencies(data.dependencies || []);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load dependencies"
            );
        } finally {
            setLoading(false);
        }
    }

    async function addDependency() {
        if (!selectedTask || !dependencyTask) {
            setError("Please select both tasks.");
            return;
        }

        if (selectedTask === dependencyTask) {
            setError("A task cannot depend on itself.");
            return;
        }

        try {
            setError("");
            setMessage("");

            const response = await fetch(`${API}/task-dependencies`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    task_id: Number(selectedTask),
                    depends_on_task_id: Number(dependencyTask)
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to add dependency");
            }

            setMessage(data.message || "Dependency added successfully!");
            setDependencyTask("");

            await fetchDependencies(selectedTask);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to add dependency"
            );
        }
    }

    async function removeDependency(dependsOnTaskId: number) {
        if (!selectedTask) return;

        const confirmDelete = window.confirm(
            "Are you sure you want to remove this dependency?"
        );

        if (!confirmDelete) return;

        try {
            setError("");
            setMessage("");

            const response = await fetch(
                `${API}/tasks/${selectedTask}/dependencies/${dependsOnTaskId}`,
                {
                    method: "DELETE"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to remove dependency");
            }

            setMessage(data.message || "Dependency removed successfully!");

            await fetchDependencies(selectedTask);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to remove dependency"
            );
        }
    }

    const availableTasks = tasks.filter(
        task => String(task.id) !== selectedTask &&
            !dependencies.some(
                dependency =>
                    dependency.depends_on_task_id === task.id
            )
    );

    return (
        <div className="dependencies-page">

            <div className="dependencies-header">
                <div>
                    <h1>Task Dependencies</h1>
                    <p>
                        Manage prerequisite tasks and their relationships.
                    </p>
                </div>

                <button
                    className="dependency-back-btn"
                    onClick={() => navigate("/dashboard")}
                >
                    Back to Dashboard
                </button>
            </div>

            {message && (
                <div className="dependency-success">
                    {message}
                </div>
            )}

            {error && (
                <div className="dependency-error">
                    {error}
                </div>
            )}

            <div className="dependency-card">

                <h2>Select Main Task</h2>

                <label>Select the task that needs a prerequisite</label>

                <select
                    value={selectedTask}
                    onChange={event => {
                        setSelectedTask(event.target.value);
                        setDependencyTask("");
                        setMessage("");
                        setError("");
                    }}
                >
                    <option value="">-- Select a task --</option>

                    {tasks.map(task => (
                        <option key={task.id} value={task.id}>
                            {task.title}
                        </option>
                    ))}
                </select>

                {selectedTask && (
                    <>
                        <div className="dependency-divider"></div>

                        <h2>Add Prerequisite Task</h2>

                        <p>
                            Select a task that must be completed before
                            the selected task.
                        </p>

                        <div className="dependency-add-row">

                            <select
                                value={dependencyTask}
                                onChange={event =>
                                    setDependencyTask(event.target.value)
                                }
                            >
                                <option value="">
                                    -- Select prerequisite task --
                                </option>

                                {availableTasks.map(task => (
                                    <option key={task.id} value={task.id}>
                                        {task.title}
                                    </option>
                                ))}
                            </select>

                            <button
                                className="dependency-add-btn"
                                onClick={addDependency}
                                disabled={!dependencyTask}
                            >
                                Add Dependency
                            </button>

                        </div>
                    </>
                )}

            </div>

            {selectedTask && (
                <div className="dependency-card">

                    <h2>Prerequisite Tasks</h2>

                    <p>
                        Tasks that must be completed before{" "}
                        <strong>
                            {tasks.find(
                                task => String(task.id) === selectedTask
                            )?.title}
                        </strong>
                    </p>

                    {loading ? (
                        <p>Loading dependencies...</p>
                    ) : dependencies.length === 0 ? (
                        <div className="dependency-empty">
                            No prerequisite tasks added yet.
                        </div>
                    ) : (
                        <div className="dependency-list">

                            {dependencies.map(dependency => (
                                <div
                                    className="dependency-item"
                                    key={dependency.id}
                                >
                                    <div>
                                        <h3>{dependency.title}</h3>

                                        <p>
                                            Status: {dependency.status}
                                        </p>

                                        <p>
                                            Priority: {dependency.priority}
                                        </p>

                                        {dependency.due_date && (
                                            <p>
                                                Due date:{" "}
                                                {String(
                                                    dependency.due_date
                                                ).slice(0, 10)}
                                            </p>
                                        )}
                                    </div>

                                    <button
                                        className="dependency-remove-btn"
                                        onClick={() =>
                                            removeDependency(
                                                dependency.depends_on_task_id
                                            )
                                        }
                                    >
                                        Remove
                                    </button>
                                </div>
                            ))}

                        </div>
                    )}

                </div>
            )}

        </div>
    );
}

export default TaskDependencies;
