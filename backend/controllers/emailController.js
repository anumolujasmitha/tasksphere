
const nodemailer = require("nodemailer");
require("dotenv").config();

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    }
});

// SEND EMAIL
async function sendEmail(to, subject, message) {
    try {
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to,
            subject,
            text: message
        });

        console.log("Email sent successfully");
        return true;

    } catch (error) {
        console.log("Email sending error:", error.message);
        return false;
    }
}

module.exports = { sendEmail };
