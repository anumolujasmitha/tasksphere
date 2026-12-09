
import { useEffect, useState } from "react";
import "../styles/Notifications.css";

interface Notification {
    id: number;
    user_id: number;
    task_id: number | null;
    message: string;
    is_read: boolean | number;
    created_at: string;
    task_title: string | null;
}

const API = "http://localhost:5002/api";

function Notifications() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const userId = Number(localStorage.getItem("userId"));

    const fetchNotifications = async () => {
        if (!userId) {
            setError("Please log in to view notifications.");
            setLoading(false);
            return;
        }

        try {
            const response = await fetch(
                `${API}/notifications/${userId}`
            );

            if (!response.ok) {
                throw new Error("Failed to fetch notifications");
            }

            const data = await response.json();
            setNotifications(data);
            setError("");
        } catch (err) {
            setError("Unable to load notifications. Check your backend.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    const markAsRead = async (notificationId: number) => {
        try {
            const response = await fetch(
                `${API}/notifications/read/${notificationId}/${userId}`,
                { method: "PUT" }
            );

            if (!response.ok) {
                throw new Error("Failed to update notification");
            }

            setNotifications(previous =>
                previous.map(notification =>
                    notification.id === notificationId
                        ? { ...notification, is_read: true }
                        : notification
                )
            );
        } catch (err) {
            alert("Unable to mark notification as read.");
        }
    };

    const markAllAsRead = async () => {
        try {
            const response = await fetch(
                `${API}/notifications/read-all/${userId}`,
                { method: "PUT" }
            );

            if (!response.ok) {
                throw new Error("Failed to update notifications");
            }

            setNotifications(previous =>
                previous.map(notification => ({
                    ...notification,
                    is_read: true
                }))
            );
        } catch (err) {
            alert("Unable to mark all notifications as read.");
        }
    };

    const unreadCount = notifications.filter(
        notification => !notification.is_read
    ).length;

    if (loading) {
        return <div className="notifications-page">Loading notifications...</div>;
    }

    return (
        <div className="notifications-page">

            <div className="notifications-header">
                <div>
                    <h1>Notifications</h1>
                    <p>You have {unreadCount} unread notifications.</p>
                </div>

                <button
                    className="mark-all-button"
                    onClick={markAllAsRead}
                    disabled={unreadCount === 0}
                >
                    Mark All as Read
                </button>
            </div>

            {error && <p className="notification-error">{error}</p>}

            {!error && notifications.length === 0 && (
                <div className="empty-notifications">
                    <h2>No Notifications</h2>
                    <p>You are all caught up!</p>
                </div>
            )}

            <div className="notifications-list">
                {notifications.map(notification => (
                    <div
                        key={notification.id}
                        className={`notification-card ${
                            notification.is_read ? "read" : "unread"
                        }`}
                    >
                        <div className="notification-icon">
                            {notification.is_read ? "✓" : "🔔"}
                        </div>

                        <div className="notification-content">
                            <p>{notification.message}</p>

                            {notification.task_title && (
                                <small>
                                    Task: {notification.task_title}
                                </small>
                            )}

                            <small>
                                {new Date(
                                    notification.created_at
                                ).toLocaleString()}
                            </small>
                        </div>

                        {!notification.is_read && (
                            <button
                                className="mark-read-button"
                                onClick={() => markAsRead(notification.id)}
                            >
                                Mark Read
                            </button>
                        )}
                    </div>
                ))}
            </div>

        </div>
    );
}

export default Notifications;
