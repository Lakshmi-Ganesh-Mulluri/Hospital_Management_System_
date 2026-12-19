const nodemailer = require("nodemailer");

let transporter = null;

const getTransporter = () => {
    if (transporter) return transporter;

    if (!process.env.SMTP_HOST) {
        return null;
    }

    transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: process.env.SMTP_USER
            ? {
                  user: process.env.SMTP_USER,
                  pass: process.env.SMTP_PASS,
              }
            : undefined,
    });

    return transporter;
};

const sendEmail = async ({ to, subject, text, html }) => {
    const client = getTransporter();
    const from = process.env.SMTP_FROM || '"MediCare+" <no-reply@medicare.local>';

    if (!client) {
        console.log(`[MAILER:DEV] To: ${to} | Subject: ${subject}\n${text}`);
        return { mocked: true };
    }

    return client.sendMail({ from, to, subject, text, html });
};

const getFrontendUrl = () =>
    (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");

module.exports = { sendEmail, getFrontendUrl };
