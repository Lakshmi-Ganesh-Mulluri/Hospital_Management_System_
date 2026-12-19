const mongoose = require("mongoose");
const { z } = require("zod");

const objectIdString = z.string().refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: "Invalid ObjectId format",
});

const passwordSchema = z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(128, "Password must be at most 128 characters long")
    .regex(/[A-Za-z]/, "Password must contain at least one letter")
    .regex(/[0-9]/, "Password must contain at least one number");

const registerSchema = z
    .object({
        firstName: z.string().trim().min(1, "First name is required").max(50, "First name must be at most 50 characters"),
        lastName: z.string().trim().min(1, "Last name is required").max(50, "Last name must be at most 50 characters"),
        email: z.string().trim().toLowerCase().email("Invalid email address").max(120, "Email is too long"),
        password: passwordSchema,
        userType: z
            .enum(["patient", "doctor", "staff"], {
                message: "userType must be 'patient', 'doctor', or 'staff'",
            })
            .default("patient"),
        phone: z.string().trim().max(20, "Phone number must be at most 20 characters").optional().or(z.literal("")),
        specialization: z.string().trim().max(100, "Specialization is too long").optional(),
        qualification: z.string().trim().max(100, "Qualification is too long").optional(),
        experience: z.coerce.number().min(0, "Experience must be 0 or greater").max(80, "Experience is too high").optional(),
        licenseNumber: z.string().trim().max(100, "License number is too long").optional(),
        consultationFee: z.coerce.number().min(0, "Consultation fee must be 0 or greater").max(100000).optional(),
    })
    .superRefine((data, ctx) => {
        if (data.userType === "doctor") {
            if (!data.specialization) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["specialization"],
                    message: "Specialization is required for doctor registration",
                });
            }
            if (!data.licenseNumber) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["licenseNumber"],
                    message: "License number is required for doctor registration",
                });
            }
            if (data.experience === undefined || Number.isNaN(data.experience)) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["experience"],
                    message: "Experience is required for doctor registration",
                });
            }
        }
    });

const loginSchema = z.object({
    email: z.string().trim().toLowerCase().email("Invalid email address").max(120, "Email is too long"),
    password: z.string().min(1, "Password is required").max(128, "Password is too long"),
    userType: z.enum(["patient", "doctor", "staff", "admin"]).optional(),
});

const forgotPasswordSchema = z.object({
    email: z.string().trim().toLowerCase().email("Invalid email address").max(120, "Email is too long"),
});

const resetPasswordSchema = z.object({
    token: z.string().trim().min(1, "Reset token is required"),
    password: passwordSchema,
});

const deleteAccountSchema = z.object({
    password: z.string().min(1, "Current password is required").max(128, "Password is too long"),
});

const adminCreateAccountSchema = z
    .object({
        firstName: z.string().trim().min(1, "First name is required").max(50, "First name must be at most 50 characters"),
        lastName: z.string().trim().min(1, "Last name is required").max(50, "Last name must be at most 50 characters"),
        email: z.string().trim().toLowerCase().email("Invalid email address").max(120, "Email is too long"),
        password: passwordSchema,
        userType: z.enum(["doctor", "staff"], {
            message: "userType must be 'doctor' or 'staff'",
        }),
        phone: z.string().trim().max(20, "Phone number must be at most 20 characters").optional().or(z.literal("")),
        // Doctor fields
        specialization: z.string().trim().max(100).optional(),
        qualification: z.string().trim().max(100).optional(),
        licenseNumber: z.string().trim().max(100).optional(),
        experience: z.number().min(0).max(80).optional(),
        department: z.string().trim().max(100).optional(),
        consultationFee: z.number().min(0).max(100000).optional(),
        // Staff fields
        position: z.string().trim().max(100).optional(),
        employeeId: z.string().trim().max(100).optional(),
        salary: z.number().min(0).optional(),
        hireDate: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)).optional(),
        permissions: z.array(z.string()).optional(),
    })
    .superRefine((data, ctx) => {
        if (data.userType === "doctor") {
            if (!data.specialization) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["specialization"], message: "Specialization is required for doctor" });
            }
            if (!data.licenseNumber) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["licenseNumber"], message: "License number is required for doctor" });
            }
            if (data.experience === undefined) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["experience"], message: "Experience is required for doctor" });
            }
        }
        if (data.userType === "staff") {
            if (!data.position) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["position"], message: "Position is required for staff" });
            }
            if (!data.department) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["department"], message: "Department is required for staff" });
            }
            if (!data.employeeId) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["employeeId"], message: "Employee ID is required for staff" });
            }
            if (data.salary === undefined) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["salary"], message: "Salary is required for staff" });
            }
            if (!data.hireDate) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["hireDate"], message: "Hire date is required for staff" });
            }
        }
    });

const appointmentCreateSchema = z.object({
    doctorId: objectIdString,
    patientId: objectIdString.optional(),
    appointmentDate: z.string().min(1, "Appointment date is required").refine((val) => !Number.isNaN(Date.parse(val)), {
        message: "Invalid appointment date",
    }),
    timeSlot: z.string().trim().min(1, "Time slot is required").max(50, "Time slot is too long"),
    consultationFee: z.coerce.number().min(0, "Consultation fee must be non-negative").max(100000).optional(),
    symptoms: z.string().trim().max(1000).optional(),
    diagnosis: z.string().trim().max(1000).optional(),
    prescription: z.string().trim().max(2000).optional(),
    notes: z.string().trim().max(2000).optional(),
    status: z.enum(["scheduled", "confirmed", "completed", "cancelled"]).optional(),
});

const doctorAvailabilitySchema = z.object({
    isAvailable: z.boolean(),
    consultationFee: z.coerce.number().min(0).max(100000).optional(),
    qualification: z.string().trim().min(1).max(100).optional(),
});

const appointmentUpdateSchema = z
    .object({
        appointmentDate: z
            .string()
            .refine((val) => !Number.isNaN(Date.parse(val)), { message: "Invalid appointment date" })
            .optional(),
        timeSlot: z.string().trim().min(1).max(50).optional(),
        status: z.enum(["scheduled", "confirmed", "completed", "cancelled"]).optional(),
        consultationFee: z.number().min(0).max(100000).optional(),
        symptoms: z.string().trim().max(1000).optional(),
        diagnosis: z.string().trim().max(1000).optional(),
        prescription: z.string().trim().max(2000).optional(),
        notes: z.string().trim().max(2000).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided for update",
    });

const patientCreateSchema = z.object({
    userId: objectIdString.optional(),
    age: z.number().int("Age must be an integer").min(0, "Age must be at least 0").max(120, "Age must be at most 120"),
    gender: z.enum(["Male", "Female", "Other"], {
        message: "Gender must be Male, Female, or Other",
    }),
    bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", ""]).optional(),
    emergencyContact: z
        .object({
            name: z.string().trim().max(100).optional(),
            relationship: z.string().trim().max(50).optional(),
            phone: z.string().trim().max(20).optional(),
            address: z.string().trim().max(250).optional(),
        })
        .optional(),
    occupation: z.string().trim().max(100).optional(),
    maritalStatus: z.enum(["Single", "Married", "Divorced", "Widowed"]).optional(),
});

const validateBody = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
        const errors = result.error.issues.map((issue) => ({
            field: issue.path.join(".") || "body",
            message: issue.message,
        }));
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors,
        });
    }
    req.body = result.data;
    next();
};

const validateObjectIdParam = (paramName = "id") => (req, res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: [{ field: paramName, message: `Invalid ObjectId for '${paramName}'` }],
        });
    }
    next();
};

module.exports = {
    registerSchema,
    loginSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
    deleteAccountSchema,
    adminCreateAccountSchema,
    appointmentCreateSchema,
    appointmentUpdateSchema,
    doctorAvailabilitySchema,
    patientCreateSchema,
    validateBody,
    validateObjectIdParam,
};
