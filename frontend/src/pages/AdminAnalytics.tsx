
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/AdminAnalytics.css";

interface Analytics {
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    totalProjects: number;
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    inProgressTasks: number;
}

function AdminAnalytics() {
    const navigate = useNavigate();
    const adminId = localStorage.getItem("userId");

    const [analytics, setAnalytics] = useState<Analytics | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!adminId) {
            navigate("/");
            return;
        }

        const fetchAnalytics = async () => {
            try {
                const response = await fetch(
                    `http://localhost:5002/api/admin/analytics/${adminId}`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Unable to fetch analytics"
                    );
                }

                setAnalytics(data.analytics);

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

        fetchAnalytics();
    }, [adminId, navigate]);

    if (loading) {
        return <div className="analytics-loading">Loading analytics...</div>;
    }

    if (error) {
        return <div className="analytics-error">{error}</div>;
    }

    if (!analytics) {
        return <div className="analytics-error">No analytics available.</div>;
    }

    const completionPercentage =
        analytics.totalTasks > 0
            ? Math.round(
                (analytics.completedTasks / analytics.totalTasks) * 100
            )
            : 0;

    return (
        <div className="admin-analytics-container">

            <div className="analytics-header">
                <div>
                    <h1>Admin Dashboard Analytics</h1>
                    <p>Overview of TaskSphere performance</p>
                </div>

                <button onClick={() => navigate("/dashboard")}>
                    Back to Dashboard
                </button>
            </div>

            {/* USER STATISTICS */}
            <h2>User Statistics</h2>

            <div className="analytics-grid">

                <div className="analytics-card">
                    <h3>Total Users</h3>
                    <p>{analytics.totalUsers}</p>
                </div>

                <div className="analytics-card active-card">
                    <h3>Active Users</h3>
                    <p>{analytics.activeUsers}</p>
                </div>

                <div className="analytics-card inactive-card">
                    <h3>Inactive Users</h3>
                    <p>{analytics.inactiveUsers}</p>
                </div>

            </div>

            {/* PROJECT STATISTICS */}
            <h2>Project Statistics</h2>

            <div className="analytics-grid">

                <div className="analytics-card project-card">
                    <h3>Total Projects</h3>
                    <p>{analytics.totalProjects}</p>
                </div>

            </div>

            {/* TASK STATISTICS */}
            <h2>Task Statistics</h2>

            <div className="analytics-grid">

                <div className="analytics-card">
                    <h3>Total Tasks</h3>
                    <p>{analytics.totalTasks}</p>
                </div>

                <div className="analytics-card completed-card">
                    <h3>Completed Tasks</h3>
                    <p>{analytics.completedTasks}</p>
                </div>

                <div className="analytics-card pending-card">
                    <h3>Pending Tasks</h3>
                    <p>{analytics.pendingTasks}</p>
                </div>

                <div className="analytics-card progress-card">
                    <h3>In Progress</h3>
                    <p>{analytics.inProgressTasks}</p>
                </div>

            </div>

            {/* TASK COMPLETION */}
            <div className="analytics-progress-section">
                <h2>Overall Task Completion</h2>

                <h3>{completionPercentage}% Completed</h3>

                <div className="analytics-progress-bar">
                    <div
                        className="analytics-progress-fill"
                        style={{ width: `${completionPercentage}%` }}
                    />
                </div>
            </div>

        </div>
    );
}

export default AdminAnalytics;
