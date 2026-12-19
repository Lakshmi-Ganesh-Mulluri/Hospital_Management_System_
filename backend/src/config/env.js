const path = require("path");
const dotenv = require("dotenv");

// Load backend/src/.env if present (does not override already-set process.env)
dotenv.config({ path: path.join(__dirname, "..", ".env") });

function getJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
        throw new Error(
            "FATAL: JWT_SECRET environment variable must be set and at least 32 characters long."
        );
    }
    return secret;
}

function getAllowedOrigins() {
    const raw = process.env.ALLOWED_ORIGINS || "";
    return raw
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);
}

module.exports = {
    getJwtSecret,
    getAllowedOrigins,
};
