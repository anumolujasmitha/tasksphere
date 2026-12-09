
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/AdminActivityLogs.css";

interface ActivityLog {
    id: number;
    action: string;
    description: string;
    created_at: string;
    admin_name: string;
    target_user_name: string | null;
}

function AdminActivityLogs() {
    const navigate = useNavigate();

    const adminId = localStorage.getItem("userId");

    const [logs, setLogs] = useState<ActivityLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchLogs = async () => {
            try {
                const response = await fetch(
                    `http://localhost:5002/api/admin/activity-logs/${adminId}`
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Unable to fetch activity logs");
                }

                setLogs(result.logs || []);
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Something went wrong"
                );
            } finally {
                setLoading(false);
            }
        };

        if (adminId) {
            fetchLogs();
        } else {
            setError("Admin ID not found. Please login again.");
            setLoading(false);
        }
    }, [adminId]);

    return (
        <div className="activity-page">

            <div className="activity-header">
                <div>
                    <h1>Admin Activity Logs</h1>
                    <p>Track administrator actions and user account changes.</p>
                </div>

                <button
                    className="activity-back-btn"
                    onClick={() => navigate("/dashboard")}
                >
                    Back to Dashboard
                </button>
            </div>

            <div className="activity-summary">
                <div className="activity-summary-card">
                    <h3>Total Activities</h3>
                    <h2>{logs.length}</h2>
                </div>
            </div>

            <div className="activity-table-container">

                {loading ? (
                    <p className="activity-message">Loading activity logs...</p>
                ) : error ? (
                    <p className="activity-error">{error}</p>
                ) : logs.length === 0 ? (
                    <p className="activity-message">
                        No activity records found.
                    </p>
                ) : (
                    <div className="activity-table-wrapper">
                        <table className="activity-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Admin</th>
                                    <th>Action</th>
                                    <th>Target User</th>
                                    <th>Description</th>
                                    <th>Date & Time</th>
                                </tr>
                            </thead>

                            <tbody>
                                {logs.map((log) => (
                                    <tr key={log.id}>
                                        <td>{log.id}</td>
                                        <td>{log.admin_name}</td>
                                        <td>
                                            <span className={`activity-badge ${log.action.toLowerCase()}`}>
                                                {log.action.replaceAll("_", " ")}
                                            </span>
                                        </td>
                                        <td>{log.target_user_name || "N/A"}</td>
                                        <td>{log.description}</td>
                                        <td>
                                            {new Date(log.created_at).toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

            </div>
        </div>
    );
}

export default AdminActivityLogs;
