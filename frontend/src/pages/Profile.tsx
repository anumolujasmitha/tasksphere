
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Profile.css";

interface UserProfile {
    id: number;
    name: string;
    email: string;
    role: string;
}

function Profile() {
    const navigate = useNavigate();

    const userId = localStorage.getItem("userId");

    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // FETCH PROFILE
    useEffect(() => {
        if (!userId) {
            navigate("/");
            return;
        }

        const fetchProfile = async () => {
            try {
                const response = await fetch(
                    `http://localhost:5002/api/profile/${userId}`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Failed to fetch profile");
                }

                setProfile(data);
                setName(data.name);
                setEmail(data.email);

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

        fetchProfile();
    }, [userId, navigate]);

    // UPDATE PROFILE
    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!name.trim() || !email.trim()) {
            setError("Name and email are required");
            return;
        }

        try {
            setSaving(true);

            const response = await fetch(
                `http://localhost:5002/api/profile/${userId}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name,
                        email
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Profile update failed");
            }

            setProfile({
                ...profile!,
                name: data.user.name,
                email: data.user.email
            });

            localStorage.setItem("userName", data.user.name);
            localStorage.setItem("userEmail", data.user.email);

            setSuccess("Profile updated successfully!");

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong"
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="profile-loading">
                Loading profile...
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="profile-container">
                <p className="profile-error">
                    {error || "Profile not found"}
                </p>

                <button onClick={() => navigate("/dashboard")}>
                    Back to Dashboard
                </button>
            </div>
        );
    }

    return (
        <div className="profile-container">

            <div className="profile-header">
                <h1>My Profile</h1>
                <p>View and manage your account details</p>
            </div>

            <div className="profile-card">

                <div className="profile-avatar">
                    {profile.name.charAt(0).toUpperCase()}
                </div>

                <h2>{profile.name}</h2>
                <p className="profile-role">{profile.role}</p>

                <form onSubmit={handleSubmit}>

                    <div className="profile-form-group">
                        <label>Full Name</label>

                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Enter your name"
                            required
                        />
                    </div>

                    <div className="profile-form-group">
                        <label>Email Address</label>

                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter your email"
                            required
                        />
                    </div>

                    <div className="profile-form-group">
                        <label>Account Role</label>

                        <input
                            type="text"
                            value={profile.role}
                            readOnly
                        />
                    </div>

                    {error && (
                        <p className="profile-error">{error}</p>
                    )}

                    {success && (
                        <p className="profile-success">{success}</p>
                    )}

                    <button
                        type="submit"
                        className="profile-save-button"
                        disabled={saving}
                    >
                        {saving ? "Saving..." : "Save Changes"}
                    </button>

                    <button
                        type="button"
                        className="profile-password-button"
                        onClick={() => navigate("/change-password")}
                    >
                        Change Password
                    </button>

                    <button
                        type="button"
                        className="profile-back-button"
                        onClick={() => navigate("/dashboard")}
                    >
                        Back to Dashboard
                    </button>

                </form>
            </div>
        </div>
    );
}

export default Profile;
