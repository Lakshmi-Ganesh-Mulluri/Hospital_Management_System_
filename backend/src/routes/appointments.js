const express = require("express");
const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const { authenticate } = require("../middleware/auth");
const {
    appointmentCreateSchema,
    appointmentUpdateSchema,
    validateBody,
    validateObjectIdParam,
} = require("../middleware/validate");

const router = express.Router();

const getDocId = (field) => {
    if (!field) return null;
    if (typeof field === "object" && field._id) return field._id.toString();
    return field.toString();
};

const canAccessAppointment = async (user, appointment) => {
    const role = user.userType;
    if (role === "admin" || role === "staff") {
        return true;
    }
    if (role === "patient") {
        return getDocId(appointment.patientId) === user.userId.toString();
    }
    if (role === "doctor") {
        const doctorProfile = await Doctor.findOne({ userId: user.userId });
        if (!doctorProfile) return false;
        return getDocId(appointment.doctorId) === doctorProfile._id.toString();
    }
    return false;
};

const getUtcDayRange = (dateInput) => {
    const raw = String(dateInput);
    const dayMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    let parsedDate;
    if (dayMatch) {
        parsedDate = new Date(
            Date.UTC(Number(dayMatch[1]), Number(dayMatch[2]) - 1, Number(dayMatch[3]))
        );
    } else {
        const fallback = new Date(dateInput);
        parsedDate = new Date(
            Date.UTC(fallback.getUTCFullYear(), fallback.getUTCMonth(), fallback.getUTCDate())
        );
    }
    const dayStart = new Date(parsedDate);
    const dayEnd = new Date(parsedDate);
    dayEnd.setUTCHours(23, 59, 59, 999);
    return { parsedDate, dayStart, dayEnd };
};

const findConflictingSlot = async ({ doctorId, appointmentDate, timeSlot, excludeId }) => {
    const { dayStart, dayEnd } = getUtcDayRange(appointmentDate);
    const filter = {
        doctorId,
        appointmentDate: { $gte: dayStart, $lte: dayEnd },
        timeSlot,
        status: { $ne: "cancelled" },
    };
    if (excludeId) {
        filter._id = { $ne: excludeId };
    }
    return Appointment.findOne(filter);
};

const populateAppointment = (query) =>
    query
        .populate("patientId", "firstName lastName email phone")
        .populate({
            path: "doctorId",
            select: "specialization department qualification consultationFee userId isAvailable",
            populate: { path: "userId", select: "firstName lastName" },
        });

// All appointment routes require authentication
router.use(authenticate);

// GET /api/appointments - Scoped by role & ownership
router.get("/", async (req, res) => {
    try {
        const role = req.user.userType;
        let filter = {};

        if (role === "patient") {
            filter = { patientId: req.user.userId };
        } else if (role === "doctor") {
            const doctorProfile = await Doctor.findOne({ userId: req.user.userId });
            if (!doctorProfile) {
                return res.json({ success: true, data: [], count: 0 });
            }
            filter = { doctorId: doctorProfile._id };
        } else if (role !== "staff" && role !== "admin") {
            return res.status(403).json({ success: false, message: "Access denied" });
        }

        const appointments = await populateAppointment(Appointment.find(filter)).sort({ appointmentDate: 1 });

        res.json({
            success: true,
            data: appointments,
            count: appointments.length,
        });
    } catch (error) {
        console.error("Appointment fetch error:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

// GET /api/appointments/slots?doctorId=&date= - Booked time slots for a doctor on a date
router.get("/slots", async (req, res) => {
    try {
        const doctorId = String(req.query.doctorId || "").trim();
        const date = String(req.query.date || "").trim();

        if (!mongoose.Types.ObjectId.isValid(doctorId) || !date || Number.isNaN(Date.parse(date))) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: [{ field: "query", message: "Valid doctorId and date are required" }],
            });
        }

        const doctor = await Doctor.findById(doctorId);
        if (!doctor) {
            return res.status(404).json({ success: false, message: "Selected doctor not found" });
        }

        const { dayStart, dayEnd } = getUtcDayRange(date);
        const booked = await Appointment.find({
            doctorId,
            appointmentDate: { $gte: dayStart, $lte: dayEnd },
            status: { $ne: "cancelled" },
        }).select("timeSlot");

        res.json({
            success: true,
            isAvailable: Boolean(doctor.isAvailable),
            bookedSlots: booked.map((item) => item.timeSlot),
        });
    } catch (error) {
        console.error("Appointment slots error:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

// GET /api/appointments/:id - Ownership enforced
router.get("/:id", validateObjectIdParam("id"), async (req, res) => {
    try {
        const appointment = await populateAppointment(Appointment.findById(req.params.id));

        if (!appointment) {
            return res.status(404).json({ success: false, message: "Appointment not found" });
        }

        const allowed = await canAccessAppointment(req.user, appointment);
        if (!allowed) {
            return res.status(403).json({ success: false, message: "Access denied. You do not own this appointment." });
        }

        res.json({ success: true, data: appointment });
    } catch (error) {
        console.error("Appointment get error:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

// POST /api/appointments - Patients can only book for themselves
router.post("/", validateBody(appointmentCreateSchema), async (req, res) => {
    try {
        const role = req.user.userType;
        const {
            doctorId,
            patientId,
            appointmentDate,
            timeSlot,
            consultationFee,
            symptoms,
            diagnosis,
            prescription,
            notes,
            status,
        } = req.body;

        let targetPatientId;
        if (role === "patient") {
            if (patientId && patientId !== req.user.userId.toString()) {
                return res.status(403).json({
                    success: false,
                    message: "Patients can only create appointments for themselves",
                });
            }
            targetPatientId = req.user.userId;
        } else if (role === "staff" || role === "admin") {
            if (!patientId) {
                return res.status(400).json({
                    success: false,
                    message: "Validation failed",
                    errors: [{ field: "patientId", message: "patientId is required" }],
                });
            }
            targetPatientId = patientId;
        } else {
            return res.status(403).json({ success: false, message: "Access denied" });
        }

        const doctor = await Doctor.findById(doctorId);
        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Selected doctor not found",
            });
        }

        if (!doctor.isAvailable) {
            return res.status(400).json({
                success: false,
                message: "This doctor is currently unavailable for booking.",
            });
        }

        const { parsedDate } = getUtcDayRange(appointmentDate);
        const existingSlot = await findConflictingSlot({ doctorId, appointmentDate, timeSlot });

        if (existingSlot) {
            return res.status(409).json({
                success: false,
                message: "This time slot is already booked for the selected doctor.",
            });
        }

        const created = await Appointment.create({
            doctorId,
            patientId: targetPatientId,
            appointmentDate: parsedDate,
            timeSlot,
            consultationFee: role === "patient" ? doctor.consultationFee : (consultationFee ?? doctor.consultationFee),
            symptoms: symptoms || "",
            diagnosis: role === "patient" ? "" : diagnosis || "",
            prescription: role === "patient" ? "" : prescription || "",
            notes: notes || "",
            status: role === "patient" ? "scheduled" : status || "scheduled",
        });

        const appointment = await populateAppointment(Appointment.findById(created._id));

        res.status(201).json({
            success: true,
            data: appointment,
            message: "Appointment created successfully",
        });
    } catch (error) {
        console.error("Appointment create error:", error);
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This time slot is already booked for the selected doctor.",
            });
        }
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

// PUT /api/appointments/:id - Ownership enforced
router.put("/:id", validateObjectIdParam("id"), validateBody(appointmentUpdateSchema), async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);
        if (!appointment) {
            return res.status(404).json({ success: false, message: "Appointment not found" });
        }

        const allowed = await canAccessAppointment(req.user, appointment);
        if (!allowed) {
            return res.status(403).json({ success: false, message: "Access denied. You do not own this appointment." });
        }

        const role = req.user.userType;
        const updates = { ...req.body };
        if (updates.appointmentDate) {
            updates.appointmentDate = new Date(updates.appointmentDate);
        }
        if (role === "patient") {
            delete updates.diagnosis;
            delete updates.prescription;
            delete updates.consultationFee;
            if (updates.status && updates.status !== "cancelled") {
                return res.status(403).json({
                    success: false,
                    message: "Patients can only cancel their appointments",
                });
            }
        }

        const nextDate = updates.appointmentDate || appointment.appointmentDate;
        const nextSlot = updates.timeSlot || appointment.timeSlot;
        const nextDoctorId = appointment.doctorId;
        if (updates.appointmentDate || updates.timeSlot) {
            const conflict = await findConflictingSlot({
                doctorId: nextDoctorId,
                appointmentDate: nextDate,
                timeSlot: nextSlot,
                excludeId: appointment._id,
            });
            if (conflict) {
                return res.status(409).json({
                    success: false,
                    message: "This time slot is already booked for the selected doctor.",
                });
            }
        }

        const updated = await populateAppointment(
            Appointment.findByIdAndUpdate(req.params.id, updates, {
                new: true,
                runValidators: true,
            })
        );

        res.json({
            success: true,
            data: updated,
            message: "Appointment updated successfully",
        });
    } catch (error) {
        console.error("Appointment update error:", error);
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This time slot is already booked for the selected doctor.",
            });
        }
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

// DELETE /api/appointments/:id - Ownership enforced
router.delete("/:id", validateObjectIdParam("id"), async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);
        if (!appointment) {
            return res.status(404).json({ success: false, message: "Appointment not found" });
        }

        const allowed = await canAccessAppointment(req.user, appointment);
        if (!allowed) {
            return res.status(403).json({ success: false, message: "Access denied. You do not own this appointment." });
        }

        await Appointment.findByIdAndDelete(req.params.id);

        res.json({
            success: true,
            data: appointment,
            message: "Appointment deleted successfully",
        });
    } catch (error) {
        console.error("Appointment delete error:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
});

module.exports = router;
