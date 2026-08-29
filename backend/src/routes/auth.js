// backend/routes/auth.js
const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "medicare_secret_key_2024";

// ✅ Register
router.post("/register", async(req, res) => {
    try {
        const { firstName, lastName, email, password, userType, phone } = req.body;
        const normalizedEmail = (email || "").toLowerCase();

        if (!firstName || !lastName || !normalizedEmail || !password) {
            return res.status(400).json({ success: false, message: "First name, last name, email, and password are required" });
        }

        if (await User.findOne({ email: normalizedEmail })) {
            return res.status(409).json({ success: false, message: "Email already exists" });
        }

        const user = await User.create({
            firstName,
            lastName,
            email: normalizedEmail,
            password,
            userType,
            phone
        });

        const token = jwt.sign({ userId: user._id, userType: user.userType }, JWT_SECRET, { expiresIn: "24h" });

        const safeUser = user.toObject();
        delete safeUser.password;

        res.json({ success: true, message: "Registered", token, user: safeUser });
    } catch (err) {
        console.error("Auth register error:", err);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

// ✅ Login
router.post("/login", async(req, res) => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = (email || "").toLowerCase();

        const user = await User.findOne({ email: normalizedEmail });
        if (!user) return res.status(401).json({ success: false, message: "Invalid email or password" });

        const match = await user.comparePassword(password);
        if (!match) return res.status(401).json({ success: false, message: "Invalid email or password" });

        const token = jwt.sign({ userId: user._id, userType: user.userType }, JWT_SECRET, { expiresIn: "24h" });

        const safeUser = user.toObject();
        delete safeUser.password;

        res.json({ success: true, message: "Login successful", token, user: safeUser });

    } catch (err) {
        console.error("Auth login error:", err);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

module.exports = router;