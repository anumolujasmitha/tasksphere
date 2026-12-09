
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/AdminUsers.css";

interface User {
    id: number;
    name: string;
    email: string;
    role: string;
    is_active: number | boolean;
}

function AdminUsers() {
    const navigate = useNavigate();
    const adminId = localStorage.getItem("userId");

    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [updatingId, setUpdatingId] = useState<number | null>(null);
    const [statusUpdatingId, setStatusUpdatingId] = useState<number | null>(null);

    // CHECK USER STATUS
    const isActive = (user: User) =>
        Number(user.is_active) === 1;

    // FETCH ALL USERS
    useEffect(() => {
        if (!adminId) {
            navigate("/");
            return;
        }

        const fetchUsers = async () => {
            try {
                const response = await fetch(
                    `http://localhost:5002/api/admin/users/${adminId}`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Unable to fetch users");
                }

                setUsers(
                    data.users.map((user: User) => ({
                        ...user,
                        is_active: Number(user.is_active)
                    }))
                );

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

        fetchUsers();
    }, [adminId, navigate]);

    // UPDATE USER ROLE
    const handleRoleChange = async (userId: number, role: string) => {
        setError("");
        setSuccess("");

        try {
            setUpdatingId(userId);

            const response = await fetch(
                `http://localhost:5002/api/admin/users/${userId}/role/${adminId}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ role })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to update role");
            }

            setUsers(previousUsers =>
                previousUsers.map(user =>
                    user.id === userId
                        ? { ...user, role }
                        : user
                )
            );

            setSuccess("User role updated successfully!");

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong"
            );
        } finally {
            setUpdatingId(null);
        }
    };

    // CHANGE USER ACCOUNT STATUS
    const handleStatusChange = async (
        userId: number,
        userName: string,
        currentlyActive: boolean
    ) => {
        const action = currentlyActive ? "deactivate" : "reactivate";

        const confirmed = window.confirm(
            `Are you sure you want to ${action} ${userName}'s account?`
        );

        if (!confirmed) return;

        setError("");
        setSuccess("");

        try {
            setStatusUpdatingId(userId);

            const url = currentlyActive
                ? `http://localhost:5002/api/admin/users/deactivate/${adminId}/${userId}`
                : `http://localhost:5002/api/admin/users/reactivate/${adminId}/${userId}`;

            const response = await fetch(url, {
                method: "PUT"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || `Unable to ${action} user`
                );
            }

            setUsers(previousUsers =>
                previousUsers.map(user =>
                    user.id === userId
                        ? {
                            ...user,
                            is_active: currentlyActive ? 0 : 1
                        }
                        : user
                )
            );

            setSuccess(
                currentlyActive
                    ? "User account deactivated successfully!"
                    : "User account reactivated successfully!"
            );

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong"
            );
        } finally {
            setStatusUpdatingId(null);
        }
    };

    // SUMMARY COUNTS
    const activeUsers = users.filter(isActive).length;
    const inactiveUsers = users.length - activeUsers;

    if (loading) {
        return <div className="admin-loading">Loading users...</div>;
    }

    return (
        <div className="admin-users-container">

            <div className="admin-users-header">
                <div>
                    <h1>Admin User Management</h1>
                    <p>Manage registered TaskSphere users</p>
                </div>

                <button
                    className="admin-back-button"
                    onClick={() => navigate("/dashboard")}
                >
                    Back to Dashboard
                </button>
            </div>

            {error && (
                <p className="admin-error">{error}</p>
            )}

            {success && (
                <p className="admin-success">{success}</p>
            )}

            {/* USER SUMMARY */}
            <div className="admin-users-summary">
                <h3>Total Users: {users.length}</h3>
                <h3>Active Users: {activeUsers}</h3>
                <h3>Inactive Users: {inactiveUsers}</h3>
            </div>

            {/* USERS TABLE */}
            <div className="admin-table-wrapper">
                <table className="admin-users-table">

                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Account Status</th>
                            <th>Manage Role</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>
                        {users.map(user => {
                            const active = isActive(user);

                            return (
                                <tr key={user.id}>
                                    <td>{user.id}</td>
                                    <td>{user.name}</td>
                                    <td>{user.email}</td>

                                    <td>
                                        <span className={`admin-role ${user.role.toLowerCase()}`}>
                                            {user.role}
                                        </span>
                                    </td>

                                    {/* ACCOUNT STATUS */}
                                    <td>
                                        <span
                                            className={
                                                active
                                                    ? "admin-status-active"
                                                    : "admin-status-inactive"
                                            }
                                        >
                                            {active ? "Active" : "Inactive"}
                                        </span>
                                    </td>

                                    {/* ROLE MANAGEMENT */}
                                    <td>
                                        <select
                                            value={user.role}
                                            disabled={
                                                updatingId === user.id ||
                                                statusUpdatingId === user.id
                                            }
                                            onChange={(e) =>
                                                handleRoleChange(
                                                    user.id,
                                                    e.target.value
                                                )
                                            }
                                        >
                                            <option value="EMPLOYEE">EMPLOYEE</option>
                                            <option value="MANAGER">MANAGER</option>
                                            <option value="ADMIN">ADMIN</option>
                                        </select>

                                        {updatingId === user.id && (
                                            <small> Updating...</small>
                                        )}
                                    </td>

                                    {/* ACTIVATE / DEACTIVATE */}
                                    <td>
                                        <button
                                            className={
                                                active
                                                    ? "admin-delete-button"
                                                    : "admin-reactivate-button"
                                            }
                                            disabled={
                                                user.id === Number(adminId) ||
                                                statusUpdatingId === user.id
                                            }
                                            onClick={() =>
                                                handleStatusChange(
                                                    user.id,
                                                    user.name,
                                                    active
                                                )
                                            }
                                        >
                                            {statusUpdatingId === user.id
                                                ? "Please wait..."
                                                : active
                                                    ? "Deactivate"
                                                    : "Reactivate"}
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}

                        {users.length === 0 && (
                            <tr>
                                <td colSpan={7}>
                                    No users found
                                </td>
                            </tr>
                        )}
                    </tbody>

                </table>
            </div>

        </div>
    );
}

export default AdminUsers;
