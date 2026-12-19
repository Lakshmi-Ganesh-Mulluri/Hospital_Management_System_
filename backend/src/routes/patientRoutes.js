const express = require("express");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const User = require("../models/User");
const { authenticate, authorize } = require("../middleware/auth");
const {
    patientCreateSchema,
    validateBody,
    validateObjectIdParam,
} = require("../middleware/validate");

const router = express.Router();

// All patient routes require authentication
router.use(authenticate);

// GET /api/patients - Doctor/Staff/Admin only
router.get("/", authorize("doctor", "staff", "admin"), async (req, res) => {
    try {
        const role = req.user.userType;
        let patients;

        if (role === "doctor") {
            const doctorProfile = await Doctor.findOne({ userId: req.user.userId });
            if (!doctorProfile) {
                return res.json({ success: true, data: [], count: 0 });
            }
            const appointments = await Appointment.find({ doctorId: doctorProfile._id }).select("patientId");
            const patientUserIds = [...new Set(appointments.map((a) => a.patientId.toString()))];
            const profiles = await Patient.find({ userId: { $in: patientUserIds } }).populate(
                "userId",
                "firstName lastName email phone"
            );
            const profileUserIds = new Set(profiles.map((p) => p.userId?._id?.toString() || p.userId.toString()));
            const missingIds = patientUserIds.filter((id) => !profileUserIds.has(id));
            const missingUsers = missingIds.length
                ? await User.find({ _id: { $in: missingIds } }).select("firstName lastName email phone")
                : [];
            const synthetic = missingUsers.map((u) => ({
                _id: u._id,
                userId: u,
                age: null,
                gender: null,
                bloodGroup: "",
            }));
            patients = [...profiles, ...synthetic];
        } else {
            patients = await Patient.find().populate("userId", "firstName lastName email phone");
        }

        res.json({
            success: true,
            data: patients,
            count: patients.length,
        });
    } catch (error) {
        console.error("Patient fetch error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// GET /api/patients/my-profile - Logged-in user's own patient profile
router.get(
    "/my-profile",
    authorize("patient", "doctor", "staff", "admin"),
    async (req, res) => {
        try {
            const patient = await Patient.findOne({ userId: req.user.userId }).populate(
                "userId",
                "firstName lastName email phone"
            );
            if (!patient) {
                return res.json({ success: true, patient: null });
            }
            res.json({ success: true, patient });
        } catch (error) {
            console.error("Patient profile error:", error);
            res.status(500).json({ success: false, message: "Server error" });
        }
    }
);

// GET /api/patients/:id - Ownership enforced (patient can only read own profile)
router.get("/:id", validateObjectIdParam("id"), async (req, res) => {
    try {
        const patient = await Patient.findById(req.params.id).populate(
            "userId",
            "firstName lastName email phone"
        );
        if (!patient) {
            return res.status(404).json({ success: false, message: "Patient data not found" });
        }

        const role = req.user.userType;
        const ownerId =
            patient.userId && typeof patient.userId === "object" && patient.userId._id
                ? patient.userId._id.toString()
                : patient.userId.toString();

        if (role === "patient" && ownerId !== req.user.userId.toString()) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only view your own patient profile.",
            });
        }
        if (role === "doctor") {
            const doctorProfile = await Doctor.findOne({ userId: req.user.userId });
            const hasCareRelationship =
                doctorProfile &&
                (await Appointment.exists({
                    doctorId: doctorProfile._id,
                    patientId: ownerId,
                }));
            if (!hasCareRelationship) {
                return res.status(403).json({
                    success: false,
                    message: "Access denied. You can only view patients linked to your appointments.",
                });
            }
        } else if (role !== "patient" && role !== "staff" && role !== "admin") {
            return res.status(403).json({ success: false, message: "Access denied" });
        }

        res.json({ success: true, patient });
    } catch (error) {
        console.error("Patient get error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// POST /api/patients - Patients can only create their own profile
router.post("/", validateBody(patientCreateSchema), async (req, res) => {
    try {
        const role = req.user.userType || req.user.role;
        let targetUserId;

        if (role === "patient") {
            if (req.body.userId && req.body.userId !== req.user.userId.toString()) {
                return res.status(403).json({
                    success: false,
                    message: "Patients can only create their own profile",
                });
            }
            targetUserId = req.user.userId;
        } else if (role === "staff" || role === "admin") {
            if (!req.body.userId) {
                return res.status(400).json({
                    success: false,
                    message: "Validation failed",
                    errors: [{ field: "userId", message: "userId is required" }],
                });
            }
            targetUserId = req.body.userId;
        } else {
            return res.status(403).json({ success: false, message: "Access denied" });
        }

        const patient = await Patient.create({
            ...req.body,
            userId: targetUserId,
        });

        res.status(201).json({
            success: true,
            message: "Patient added successfully",
            patient,
        });
    } catch (error) {
        console.error("Patient create error:", error);
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Patient profile already exists for this user",
            });
        }
        res.status(500).json({ success: false, message: "Server error" });
    }
});

module.exports = router;
