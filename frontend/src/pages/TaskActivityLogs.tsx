
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/TaskActivityLogs.css";

const API = "http://localhost:5002/api";
const RECORDS_PER_PAGE = 5;

interface TaskActivity {
    id: number;
    task_id: number | null;
    action: string;
    description: string;
    created_at: string;
    user_name: string | null;
}

function TaskActivityLogs() {
    const navigate = useNavigate();

    const adminId = localStorage.getItem("userId");

    const [logs, setLogs] = useState<TaskActivity[]>([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [search, setSearch] = useState("");
    const [actionFilter, setActionFilter] = useState("ALL");
    const [currentPage, setCurrentPage] = useState(1);

    // FETCH ACTIVITY LOGS
    useEffect(() => {
        fetchTaskActivityLogs();
    }, []);

    async function fetchTaskActivityLogs() {
        setLoading(true);
        setMessage("");

        try {
            const response = await fetch(
                `${API}/admin/task-activity-logs/${adminId}`
            );

            const data = await response.json();

            if (!response.ok) {
                setMessage(
                    data.message || "Unable to fetch task activity logs."
                );
                return;
            }

            setLogs(Array.isArray(data.logs) ? data.logs : []);

        } catch (error) {
            console.error("Task activity logs error:", error);
            setMessage("Server connection failed.");
        } finally {
            setLoading(false);
        }
    }

    // SEARCH AND FILTER
    const filteredLogs = useMemo(() => {
        return logs.filter(log => {
            const searchText = search.toLowerCase();

            const matchesSearch =
                log.description?.toLowerCase().includes(searchText) ||
                log.user_name?.toLowerCase().includes(searchText) ||
                String(log.task_id ?? "").includes(searchText) ||
                String(log.id).includes(searchText);

            const matchesAction =
                actionFilter === "ALL" ||
                log.action === actionFilter;

            return matchesSearch && matchesAction;
        });
    }, [logs, search, actionFilter]);

    // PAGINATION
    const totalPages = Math.ceil(
        filteredLogs.length / RECORDS_PER_PAGE
    );

    const paginatedLogs = filteredLogs.slice(
        (currentPage - 1) * RECORDS_PER_PAGE,
        currentPage * RECORDS_PER_PAGE
    );

    // RESET PAGE WHEN SEARCH OR FILTER CHANGES
    useEffect(() => {
        setCurrentPage(1);
    }, [search, actionFilter]);

    // ADJUST PAGE WHEN RECORD COUNT CHANGES
    useEffect(() => {
        if (totalPages > 0 && currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    // EXPORT ACTIVITY LOGS TO CSV
    function exportToCSV() {
        const headers = [
            "ID",
            "Task ID",
            "User",
            "Action",
            "Description",
            "Date & Time"
        ];

        const rows = filteredLogs.map(log => [
            log.id,
            log.task_id ?? "Deleted Task",
            log.user_name || "Unknown User",
            log.action,
            log.description || "",
            new Date(log.created_at).toLocaleString()
        ]);

        const csvContent = [
            headers,
            ...rows
        ].map(row =>
            row.map(value =>
                `"${String(value).replace(/"/g, '""')}"`
            ).join(",")
        ).join("\n");

        const blob = new Blob(
            ["\uFEFF" + csvContent],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "TaskSphere_Task_Activity_Logs.csv";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);
    }

    return (
        <div className="task-activity-container">

            {/* HEADER */}
            <div className="task-activity-header">

                <div>
                    <h1>Task Activity Logs</h1>
                    <p>
                        Track all task-related activities in TaskSphere.
                    </p>
                </div>

                <div>
                    <button
                        type="button"
                        onClick={exportToCSV}
                        disabled={filteredLogs.length === 0 || loading}
                    >
                        Export CSV
                    </button>

                    <button
                        type="button"
                        onClick={fetchTaskActivityLogs}
                        disabled={loading}
                    >
                        {loading ? "Refreshing..." : "Refresh"}
                    </button>

                    <button
                        type="button"
                        onClick={() => navigate("/dashboard")}
                    >
                        Back to Dashboard
                    </button>
                </div>

            </div>

            {/* SUMMARY */}
            <div className="task-activity-summary">

                <div className="task-activity-card">
                    <h3>Total Activities</h3>
                    <p>{logs.length}</p>
                </div>

                <div className="task-activity-card">
                    <h3>Filtered Activities</h3>
                    <p>{filteredLogs.length}</p>
                </div>

            </div>

            {/* SEARCH AND FILTER */}
            <div className="task-activity-filters">

                <input
                    type="text"
                    placeholder="Search by user, task ID or description..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />

                <select
                    value={actionFilter}
                    onChange={e => setActionFilter(e.target.value)}
                >
                    <option value="ALL">All Activities</option>
                    <option value="TASK_CREATED">Task Created</option>
                    <option value="TASK_UPDATED">Task Updated</option>
                    <option value="TASK_STATUS_UPDATED">
                        Status Updated
                    </option>
                    <option value="TASK_DELETED">Task Deleted</option>
                </select>

            </div>

            {/* CONTENT */}
            {loading ? (
                <p className="task-activity-message">
                    Loading task activity logs...
                </p>
            ) : message ? (
                <p className="task-activity-message">
                    {message}
                </p>
            ) : filteredLogs.length === 0 ? (
                <p className="task-activity-message">
                    No matching task activities found.
                </p>
            ) : (
                <>
                    <div className="task-activity-table-container">

                        <table className="task-activity-table">

                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Task ID</th>
                                    <th>User</th>
                                    <th>Action</th>
                                    <th>Description</th>
                                    <th>Date & Time</th>
                                </tr>
                            </thead>

                            <tbody>
                                {paginatedLogs.map(log => (
                                    <tr key={log.id}>
                                        <td>{log.id}</td>

                                        <td>
                                            {log.task_id === null
                                                ? "Deleted Task"
                                                : log.task_id}
                                        </td>

                                        <td>
                                            {log.user_name || "Unknown User"}
                                        </td>

                                        <td>
                                            <span className="task-action-badge">
                                                {log.action.replace(/_/g, " ")}
                                            </span>
                                        </td>

                                        <td>{log.description || "-"}</td>

                                        <td>
                                            {new Date(
                                                log.created_at
                                            ).toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>

                        </table>

                    </div>

                    {/* PAGINATION */}
                    <div className="task-activity-pagination">

                        <button
                            disabled={currentPage === 1}
                            onClick={() =>
                                setCurrentPage(prev => prev - 1)
                            }
                        >
                            Previous
                        </button>

                        <span>
                            Page {currentPage} of {totalPages}
                        </span>

                        <button
                            disabled={currentPage >= totalPages}
                            onClick={() =>
                                setCurrentPage(prev => prev + 1)
                            }
                        >
                            Next
                        </button>

                    </div>

                </>
            )}

        </div>
    );
}

export default TaskActivityLogs;
