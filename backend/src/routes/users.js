const express = require("express");
const User = require("../models/User");
const { authenticate, authorize } = require("../middleware/auth");
const { validateObjectIdParam } = require("../middleware/validate");

const router = express.Router();

// All user routes require authentication
router.use(authenticate);

// GET /api/users - Staff/Admin only (never return password hashes)
router.get("/", authorize("staff", "admin"), async (req, res) => {
    try {
        const users = await User.find().select("-password");

        res.json({
            success: true,
            data: users,
            count: users.length,
        });
    } catch (error) {
        console.error("User fetch error:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

// GET /api/users/:id - Own user or Staff/Admin (never return password hashes)
router.get("/:id", validateObjectIdParam("id"), async (req, res) => {
    try {
        const role = req.user.userType || req.user.role;
        const isSelf = req.params.id === req.user.userId.toString();

        if (!isSelf && role !== "staff" && role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only view your own user record.",
            });
        }

        const user = await User.findById(req.params.id).select("-password");
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        res.json({
            success: true,
            data: user,
        });
    } catch (error) {
        console.error("User get error:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

module.exports = router;
