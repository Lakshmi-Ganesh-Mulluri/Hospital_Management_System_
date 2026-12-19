const express = require("express");
const { authenticate, authorize } = require("../middleware/auth");
const Staff = require("../models/Staff");
const Patient = require("../models/Patient");

const router = express.Router();

// All staff routes require authentication and staff/admin role
router.use(authenticate, authorize("staff", "admin"));

// GET /api/staff - List all staff members
router.get("/", async (req, res) => {
    try {
        const staff = await Staff.find().populate("userId", "firstName lastName email phone");
        res.json({
            success: true,
            data: staff,
            count: staff.length,
        });
    } catch (error) {
        console.error("Staff fetch error:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

// GET /api/staff/dashboard - Staff dashboard
router.get("/dashboard", async (req, res) => {
    try {
        const staffProfile = await Staff.findOne({ userId: req.user.userId }).populate(
            "userId",
            "firstName lastName email phone"
        );
        const patientCount = await Patient.countDocuments();
        res.json({
            success: true,
            message: "Staff dashboard access granted",
            data: { staffProfile, patientCount },
        });
    } catch (error) {
        console.error("Staff dashboard error:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

// GET /api/staff/patients - Staff can view patient list
router.get("/patients", async (req, res) => {
    try {
        const patients = await Patient.find().populate("userId", "firstName lastName email phone");
        res.json({
            success: true,
            message: "Staff can view patient list",
            data: patients,
            count: patients.length,
        });
    } catch (error) {
        console.error("Staff patients fetch error:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

module.exports = router;
