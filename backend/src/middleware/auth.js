const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { getJwtSecret } = require("../config/env");

const authenticate = async (req, res, next) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({ success: false, message: "Access denied. No token provided." });
    }

    const token = header.split(" ")[1];
    if (!token) {
        return res.status(401).json({ success: false, message: "Access denied. No token provided." });
    }

    try {
        const decoded = jwt.verify(token, getJwtSecret());
        if (decoded.type === "refresh") {
            return res.status(401).json({ success: false, message: "Invalid token type." });
        }

        const user = await User.findById(decoded.userId).select("email userType");
        if (!user) {
            return res.status(401).json({ success: false, message: "User not found." });
        }

        // Role always comes from the live database record, never from a forged/stale JWT claim
        req.user = {
            userId: user._id,
            email: user.email,
            userType: user.userType,
            type: "access",
        };
        next();
    } catch (err) {
        return res.status(401).json({ success: false, message: "Invalid or expired token." });
    }
};

const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ success: false, message: "Authentication required." });
        }

        const userRole = req.user.userType;
        if (!roles.includes(userRole)) {
            return res.status(403).json({ success: false, message: "Access denied. Insufficient permissions." });
        }

        next();
    };
};

module.exports = { authenticate, authorize };
