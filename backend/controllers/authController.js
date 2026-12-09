
const db = require("../config/db");
const bcrypt = require("bcryptjs");

// REGISTER USER
async function registerUser(req, res, data) {
    const { name, email, password } = data;

    if (!name || !email || !password) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "All fields are required"
        }));
    }

    if (password.length < 8) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Password must contain at least 8 characters"
        }));
    }

    try {
        const [existingUser] = await db.promise().query(
            "SELECT id FROM users WHERE email = ?",
            [email.trim().toLowerCase()]
        );

        if (existingUser.length > 0) {
            res.writeHead(409, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Email already registered"
            }));
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await db.promise().query(
            `INSERT INTO users (name, email, password, role, is_active)
             VALUES (?, ?, ?, ?, ?)`,
            [name.trim(), email.trim().toLowerCase(), hashedPassword, "EMPLOYEE", 1]
        );

        res.writeHead(201, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Registration successful"
        }));

    } catch (error) {
        console.log("Registration error:", error.message);

        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Server error during registration"
        }));
    }
}

// LOGIN USER
async function loginUser(req, res, data) {
    const { email, password } = data;

    if (!email || !password) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Email and password are required"
        }));
    }

    try {
        const [users] = await db.promise().query(
            "SELECT * FROM users WHERE email = ?",
            [email.trim().toLowerCase()]
        );

        if (users.length === 0) {
            res.writeHead(401, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Invalid email or password"
            }));
        }

        const user = users[0];

        // VERIFY PASSWORD
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            res.writeHead(401, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Invalid email or password"
            }));
        }

        // CHECK ACCOUNT STATUS
        if (Number(user.is_active) !== 1) {
            res.writeHead(403, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Your account has been deactivated. Contact the administrator."
            }));
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Login successful",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        }));

    } catch (error) {
        console.log("Login error:", error.message);

        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Server error during login"
        }));
    }
}

// GET USER PROFILE
async function getUserProfile(req, res, userId) {
    try {
        const [users] = await db.promise().query(
            "SELECT id, name, email, role FROM users WHERE id = ?",
            [Number(userId)]
        );

        if (users.length === 0) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "User not found"
            }));
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify(users[0]));

    } catch (error) {
        console.log("Profile fetch error:", error.message);

        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to fetch profile"
        }));
    }
}

// UPDATE USER PROFILE
async function updateUserProfile(req, res, userId, data) {
    const { name, email } = data;

    if (!name || !name.trim() || !email || !email.trim()) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Name and email are required"
        }));
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    try {
        const [existingUser] = await db.promise().query(
            "SELECT id FROM users WHERE email = ? AND id != ?",
            [cleanEmail, Number(userId)]
        );

        if (existingUser.length > 0) {
            res.writeHead(409, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Email already used by another account"
            }));
        }

        const [result] = await db.promise().query(
            "UPDATE users SET name = ?, email = ? WHERE id = ?",
            [cleanName, cleanEmail, Number(userId)]
        );

        if (result.affectedRows === 0) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "User not found"
            }));
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Profile updated successfully",
            user: {
                id: Number(userId),
                name: cleanName,
                email: cleanEmail
            }
        }));

    } catch (error) {
        console.log("Profile update error:", error.message);

        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to update profile"
        }));
    }
}

// CHANGE PASSWORD
async function changePassword(req, res, userId, data) {
    const { currentPassword, newPassword } = data;

    if (!currentPassword || !newPassword) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Current password and new password are required"
        }));
    }

    if (newPassword.length < 8) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "New password must contain at least 8 characters"
        }));
    }

    if (currentPassword === newPassword) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "New password must be different from current password"
        }));
    }

    try {
        const [users] = await db.promise().query(
            "SELECT password FROM users WHERE id = ?",
            [Number(userId)]
        );

        if (users.length === 0) {
            res.writeHead(404, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "User not found"
            }));
        }

        const isValid = await bcrypt.compare(
            currentPassword,
            users[0].password
        );

        if (!isValid) {
            res.writeHead(401, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({
                message: "Current password is incorrect"
            }));
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await db.promise().query(
            "UPDATE users SET password = ? WHERE id = ?",
            [hashedPassword, Number(userId)]
        );

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Password changed successfully"
        }));

    } catch (error) {
        console.log("Password change error:", error.message);

        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
            message: "Unable to change password"
        }));
    }
}

module.exports = {
    registerUser,
    loginUser,
    getUserProfile,
    updateUserProfile,
    changePassword
};
