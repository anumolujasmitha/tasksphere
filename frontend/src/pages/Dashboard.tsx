
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Dashboard.css";

interface DashboardStats {
    totalProjects: number;
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
}

interface Notification {
    id: number;
    is_read: boolean | number;
}

function Dashboard() {
    const navigate = useNavigate();
    const userRole = localStorage.getItem("userRole");
    const userName = localStorage.getItem("userName") || "User";

    const [stats, setStats] = useState<DashboardStats>({
        totalProjects: 0,
        totalTasks: 0,
        completedTasks: 0,
        pendingTasks: 0
    });

    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const completionRate = stats.totalTasks > 0
        ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
        : 0;

    useEffect(() => {
        fetch("http://localhost:5002/api/dashboard/stats")
            .then(async response => {
                if (!response.ok) {
                    throw new Error("Failed to load dashboard statistics");
                }
                return response.json();
            })
            .then((data: DashboardStats) => {
                setStats(data);
                setError("");
            })
            .catch(err => {
                console.error("Dashboard error:", err);
                setError("Unable to load dashboard statistics.");
            })
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        const userId = localStorage.getItem("userId");
        if (!userId) return;

        const fetchUnreadCount = async () => {
            try {
                const response = await fetch(
                    `http://localhost:5002/api/notifications/${userId}`
                );

                if (!response.ok) {
                    throw new Error("Failed to fetch notifications");
                }

                const data: Notification[] = await response.json();

                setUnreadCount(
                    data.filter(notification => !notification.is_read).length
                );
            } catch (error) {
                console.error("Notification count error:", error);
            }
        };

        fetchUnreadCount();

        const interval = setInterval(fetchUnreadCount, 10000);

        return () => clearInterval(interval);
    }, []);

    function handleLogout() {
        localStorage.removeItem("userId");
        localStorage.removeItem("userName");
        localStorage.removeItem("userEmail");
        localStorage.removeItem("userRole");
        navigate("/");
    }

    return (
        <div className="dashboard-container">

            <header className="dashboard-header">
                <div className="dashboard-brand">
                    <h1>TaskSphere</h1>
                    <p>Team Project & Task Management System</p>
                </div>

                <div className="dashboard-header-actions">
                    <button onClick={() => navigate("/global-search")}>
                        Global Search
                    </button>

                    <button onClick={() => navigate("/projects")}>
                        Projects
                    </button>

                    <button onClick={() => navigate("/tasks")}>
                        Tasks
                    </button>

                    <button onClick={() => navigate("/notifications")}>
                        Notifications
                        {unreadCount > 0 && (
                            <span className="notification-count">
                                {unreadCount}
                            </span>
                        )}
                    </button>

                    <button onClick={() => navigate("/profile")}>
                        My Profile
                    </button>

                    <button onClick={() => navigate("/team-chat")}>
                        Team Chat
                    </button>

                    <button onClick={() => navigate("/task-attachments")}>
                        Task Attachments
                    </button>

                    <button onClick={() => navigate("/task-dependencies")}>
                        Task Dependencies
                    </button>

                    <button onClick={() => navigate("/kanban-board")}>
                        Kanban Board
                    </button>

                    <button onClick={() => navigate("/recycle-bin")}>
                        Recycle Bin
                    </button>

                    {(userRole === "ADMIN" || userRole === "MANAGER") && (
                        <>
                            <button onClick={() => navigate("/team-management")}>
                                Team Management
                            </button>

                            <button onClick={() => navigate("/team-performance")}>
                                Team Performance
                            </button>

                            <button onClick={() => navigate("/employee-performance")}>
                                Employee Performance
                            </button>

                            <button onClick={() => navigate("/task-calendar")}>
                                Task Deadline Calendar
                            </button>
                        </>
                    )}

                    {userRole === "ADMIN" && (
                        <>
                            <button onClick={() => navigate("/admin-users")}>
                                Manage Users
                            </button>

                            <button onClick={() => navigate("/admin-analytics")}>
                                Admin Analytics
                            </button>

                            <button onClick={() => navigate("/admin-activity-logs")}>
                                Activity Logs
                            </button>

                            <button onClick={() => navigate("/task-activity-logs")}>
                                Task Activity Logs
                            </button>

                            <button onClick={() => navigate("/reports")}>
                                Reports & Analytics
                            </button>
                        </>
                    )}

                    <button className="logout-btn" onClick={handleLogout}>
                        Logout
                    </button>
                </div>
            </header>

            <main className="dashboard-content">

                <section className="dashboard-welcome">
                    <div>
                        <span className="dashboard-label">
                            WORKSPACE OVERVIEW
                        </span>

                        <h2>Welcome back, {userName}!</h2>

                        <p>
                            Manage your projects, track tasks and monitor
                            your team's progress from one place.
                        </p>
                    </div>

                    <div className="dashboard-role">
                        <span>Logged in as</span>
                        <strong>{userRole || "USER"}</strong>
                    </div>
                </section>

                {loading && (
                    <p className="dashboard-message">
                        Loading dashboard statistics...
                    </p>
                )}

                {error && (
                    <p className="dashboard-error">{error}</p>
                )}

                <section className="dashboard-overview">
                    <div className="dashboard-section-heading">
                        <h2>Project Overview</h2>
                        <p>Your current workspace statistics</p>
                    </div>

                    <div className="dashboard-cards">

                        <div className="dashboard-card project-card">
                            <span className="card-icon">📁</span>
                            <h3>Total Projects</h3>
                            <p>{stats.totalProjects}</p>
                            <span className="card-description">
                                Projects in workspace
                            </span>
                        </div>

                        <div className="dashboard-card task-card">
                            <span className="card-icon">📋</span>
                            <h3>Total Tasks</h3>
                            <p>{stats.totalTasks}</p>
                            <span className="card-description">
                                Tasks in workspace
                            </span>
                        </div>

                        <div className="dashboard-card completed-card">
                            <span className="card-icon">✅</span>
                            <h3>Completed Tasks</h3>
                            <p>{stats.completedTasks}</p>
                            <span className="card-description">
                                Successfully completed
                            </span>
                        </div>

                        <div className="dashboard-card pending-card">
                            <span className="card-icon">⏳</span>
                            <h3>Pending Tasks</h3>
                            <p>{stats.pendingTasks}</p>
                            <span className="card-description">
                                Tasks awaiting completion
                            </span>
                        </div>

                    </div>
                </section>

                <section className="dashboard-progress">
                    <div className="dashboard-section-heading">
                        <h2>Overall Task Progress</h2>
                        <p>Track the completion of workspace tasks</p>
                    </div>

                    <div className="progress-details">
                        <span>Completion Rate</span>
                        <strong>{completionRate}%</strong>
                    </div>

                    <div className="dashboard-progress-track">
                        <div
                            className="dashboard-progress-fill"
                            style={{ width: `${completionRate}%` }}
                        />
                    </div>

                    <p className="progress-caption">
                        {stats.completedTasks} of {stats.totalTasks} tasks completed
                    </p>
                </section>

                <section className="dashboard-actions">
                    <div className="dashboard-section-heading">
                        <h2>Quick Actions</h2>
                        <p>Access your frequently used features</p>
                    </div>

                    <div className="quick-action-buttons">

                        <button onClick={() => navigate("/global-search")}>
                            🔍 Global Search
                        </button>

                        <button onClick={() => navigate("/projects")}>
                            📁 Manage Projects
                        </button>

                        <button onClick={() => navigate("/tasks")}>
                            📋 Manage Tasks
                        </button>

                        <button onClick={() => navigate("/notifications")}>
                            🔔 Notifications
                            {unreadCount > 0 && (
                                <span className="notification-count">
                                    {unreadCount}
                                </span>
                            )}
                        </button>

                        <button onClick={() => navigate("/profile")}>
                            👤 My Profile
                        </button>

                        <button onClick={() => navigate("/team-chat")}>
                            💬 Team Chat
                        </button>

                        <button onClick={() => navigate("/task-attachments")}>
                            📎 Task Attachments
                        </button>

                        <button onClick={() => navigate("/task-dependencies")}>
                            🔗 Task Dependencies
                        </button>

                        <button onClick={() => navigate("/kanban-board")}>
                            📊 Kanban Board
                        </button>

                        <button onClick={() => navigate("/recycle-bin")}>
                            🗑️ Recycle Bin
                        </button>

                        {(userRole === "ADMIN" || userRole === "MANAGER") && (
                            <>
                                <button onClick={() => navigate("/team-management")}>
                                    👥 Team Management
                                </button>

                                <button onClick={() => navigate("/team-performance")}>
                                    📈 Team Performance
                                </button>

                                <button onClick={() => navigate("/employee-performance")}>
                                    👨‍💻 Employee Performance
                                </button>

                                <button onClick={() => navigate("/task-calendar")}>
                                    📅 Task Deadline Calendar
                                </button>
                            </>
                        )}

                        {userRole === "ADMIN" && (
                            <>
                                <button onClick={() => navigate("/admin-users")}>
                                    🛡️ Manage Users
                                </button>

                                <button onClick={() => navigate("/admin-analytics")}>
                                    📊 Admin Analytics
                                </button>

                                <button onClick={() => navigate("/admin-activity-logs")}>
                                    📝 Activity Logs
                                </button>

                                <button onClick={() => navigate("/task-activity-logs")}>
                                    📜 Task Activity Logs
                                </button>

                                <button onClick={() => navigate("/reports")}>
                                    📄 Reports & Analytics
                                </button>
                            </>
                        )}

                    </div>
                </section>

            </main>
        </div>
    );
}

export default Dashboard;
