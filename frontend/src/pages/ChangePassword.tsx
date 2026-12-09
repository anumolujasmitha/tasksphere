
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/ChangePassword.css";

function ChangePassword() {
    const navigate = useNavigate();

    const userId = localStorage.getItem("userId");

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    if (!userId) {
        navigate("/");
        return null;
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (!currentPassword || !newPassword || !confirmPassword) {
            setError("Please fill in all fields");
            return;
        }

        if (newPassword.length < 8) {
            setError("New password must contain at least 8 characters");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("New password and confirm password do not match");
            return;
        }

        if (currentPassword === newPassword) {
            setError("New password must be different from current password");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(
                `http://localhost:5002/api/change-password/${userId}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        currentPassword,
                        newPassword
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setError(data.message || "Unable to change password");
                return;
            }

            setMessage(data.message);

            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");

        } catch (err) {
            setError("Unable to connect to server");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="change-password-container">

            <div className="change-password-card">

                <h2>Change Password</h2>

                <p className="password-subtitle">
                    Update your account password securely.
                </p>

                <form onSubmit={handleSubmit}>

                    <div className="password-form-group">
                        <label>Current Password</label>

                        <input
                            type="password"
                            value={currentPassword}
                            onChange={(e) =>
                                setCurrentPassword(e.target.value)
                            }
                            placeholder="Enter current password"
                        />
                    </div>

                    <div className="password-form-group">
                        <label>New Password</label>

                        <input
                            type="password"
                            value={newPassword}
                            onChange={(e) =>
                                setNewPassword(e.target.value)
                            }
                            placeholder="Enter new password"
                        />
                    </div>

                    <div className="password-form-group">
                        <label>Confirm New Password</label>

                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) =>
                                setConfirmPassword(e.target.value)
                            }
                            placeholder="Confirm new password"
                        />
                    </div>

                    {error && (
                        <p className="password-error">{error}</p>
                    )}

                    {message && (
                        <p className="password-success">{message}</p>
                    )}

                    <button
                        type="submit"
                        className="password-submit-button"
                        disabled={loading}
                    >
                        {loading ? "Updating..." : "Change Password"}
                    </button>

                    <button
                        type="button"
                        className="password-back-button"
                        onClick={() => navigate("/profile")}
                    >
                        Back to Profile
                    </button>

                </form>
            </div>
        </div>
    );
}

export default ChangePassword;
