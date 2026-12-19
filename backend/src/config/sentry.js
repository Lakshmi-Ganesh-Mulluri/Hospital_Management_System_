const Sentry = require("@sentry/node");

const SENSITIVE_KEYS = [
    "password",
    "token",
    "refreshToken",
    "authorization",
    "cookie",
    "symptoms",
    "diagnosis",
    "prescription",
    "medicalHistory",
    "allergies",
    "bloodGroup",
    "notes",
    "emergencyContact",
    "insurance",
];

const scrubObject = (obj) => {
    if (!obj || typeof obj !== "object") return obj;
    if (Array.isArray(obj)) return obj.map(scrubObject);

    const cleaned = {};
    for (const [key, value] of Object.entries(obj)) {
        if (SENSITIVE_KEYS.some((s) => s.toLowerCase() === key.toLowerCase())) {
            cleaned[key] = "[REDACTED]";
        } else if (value && typeof value === "object") {
            cleaned[key] = scrubObject(value);
        } else {
            cleaned[key] = value;
        }
    }
    return cleaned;
};

const initSentry = () => {
    const dsn = process.env.SENTRY_DSN;
    if (!dsn) return false;

    Sentry.init({
        dsn,
        environment: process.env.NODE_ENV || "development",
        sendDefaultPii: false,
        beforeSend(event) {
            if (event.request) {
                // Always drop raw request bodies and cookies to avoid leaking health/auth data
                delete event.request.data;
                delete event.request.cookies;
                if (event.request.headers) {
                    event.request.headers = scrubObject(event.request.headers);
                }
            }
            if (event.extra) {
                event.extra = scrubObject(event.extra);
            }
            if (event.user) {
                delete event.user.email;
                delete event.user.ip_address;
            }
            return event;
        },
    });
    return true;
};

module.exports = { Sentry, initSentry, scrubObject };
