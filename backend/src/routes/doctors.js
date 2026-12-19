const express = require("express");
const Doctor = require("../models/Doctor");
const { authenticate, authorize } = require("../middleware/auth");
const {
    doctorAvailabilitySchema,
    validateBody,
    validateObjectIdParam,
} = require("../middleware/validate");

const router = express.Router();

// GET /api/doctors - Public doctor listing with optional availability & specialization filters
router.get("/", async (req, res) => {
    try {
        const filter = {};
        if (req.query.availableOnly === "true" || req.query.isAvailable === "true") {
            filter.isAvailable = true;
        }
        if (req.query.specialization) {
            const escaped = String(req.query.specialization)
                .trim()
                .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            filter.specialization = {
                $regex: new RegExp(escaped, "i"),
            };
        }

        let doctors = await Doctor.find(filter)
            .populate("userId", "firstName lastName")
            .sort({ createdAt: -1 });

        if (req.query.search) {
            const term = String(req.query.search).trim().toLowerCase();
            doctors = doctors.filter((doc) => {
                const fullName = `${doc.userId?.firstName || ""} ${doc.userId?.lastName || ""}`.toLowerCase();
                return (
                    fullName.includes(term) ||
                    (doc.specialization || "").toLowerCase().includes(term) ||
                    (doc.department || "").toLowerCase().includes(term)
                );
            });
        }

        res.json({
            success: true,
            data: doctors,
            count: doctors.length,
        });
    } catch (error) {
        console.error("Error fetching doctors:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching doctors",
        });
    }
});

// PUT /api/doctors/availability - Logged-in doctor updates their availability status
router.put(
    "/availability",
    authenticate,
    authorize("doctor"),
    validateBody(doctorAvailabilitySchema),
    async (req, res) => {
        try {
            const updates = { isAvailable: req.body.isAvailable };
            if (req.body.consultationFee !== undefined) {
                updates.consultationFee = req.body.consultationFee;
            }
            if (req.body.qualification !== undefined) {
                updates.qualification = req.body.qualification;
            }

            const doctor = await Doctor.findOneAndUpdate(
                { userId: req.user.userId },
                updates,
                { new: true, runValidators: true }
            ).populate("userId", "firstName lastName email phone");

            if (!doctor) {
                return res.status(404).json({
                    success: false,
                    message: "Doctor profile not found",
                });
            }

            res.json({
                success: true,
                message: `Availability updated to ${doctor.isAvailable ? "Available" : "Unavailable"}`,
                data: doctor,
            });
        } catch (error) {
            console.error("Error updating doctor availability:", error);
            res.status(500).json({
                success: false,
                message: "Server error while updating availability",
            });
        }
    }
);

// GET /api/doctors/user/:userId - Get doctor profile by user ID (authenticated)
router.get("/user/:userId", authenticate, validateObjectIdParam("userId"), async (req, res) => {
    try {
        const doctor = await Doctor.findOne({ userId: req.params.userId }).populate(
            "userId",
            "firstName lastName"
        );

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Doctor profile not found",
            });
        }

        res.json({
            success: true,
            data: doctor,
        });
    } catch (error) {
        console.error("Error fetching doctor by userId:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching doctor",
        });
    }
});

// GET /api/doctors/:id - Get doctor by ID (public listing detail)
router.get("/:id", validateObjectIdParam("id"), async (req, res) => {
    try {
        const doctor = await Doctor.findById(req.params.id).populate("userId", "firstName lastName");

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Doctor not found",
            });
        }

        res.json({
            success: true,
            data: doctor,
        });
    } catch (error) {
        console.error("Error fetching doctor:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching doctor",
        });
    }
});

module.exports = router;
