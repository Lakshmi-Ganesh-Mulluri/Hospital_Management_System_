const crypto = require("crypto");
const express = require("express");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const Staff = require("../models/Staff");
const Patient = require("../models/Patient");
const Appointment = require("../models/Appointment");
const { getJwtSecret } = require("../config/env");
const logger = require("../config/logger");
const { authenticate, authorize } = require("../middleware/auth");
const { sendEmail, getFrontendUrl } = require("../utils/mailer");
const {
    registerSchema,
    loginSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
    deleteAccountSchema,
    adminCreateAccountSchema,
    validateBody,
} = require("../middleware/validate");

const router = express.Router();

const ACCESS_TOKEN_EXPIRY = "15m";
const REFRESH_TOKEN_EXPIRY = "7d";
const REFRESH_COOKIE_NAME = "refreshToken";
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
const generateRandomToken = () => crypto.randomBytes(32).toString("hex");

const getRefreshCookieOptions = () => ({
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
});

// Simple cookie reader so we don't need an extra dependency for a single httpOnly cookie
const getCookie = (req, name) => {
    const header = req.headers.cookie;
    if (!header) return null;
    const match = header
        .split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${name}=`));
    if (!match) return null;
    return decodeURIComponent(match.slice(name.length + 1));
};

const signTokens = (user) => {
    const secret = getJwtSecret();
    const accessToken = jwt.sign(
        { userId: user._id, email: user.email, userType: user.userType, type: "access" },
        secret,
        { expiresIn: ACCESS_TOKEN_EXPIRY }
    );
    const refreshToken = jwt.sign(
        { userId: user._id, type: "refresh" },
        secret,
        { expiresIn: REFRESH_TOKEN_EXPIRY }
    );
    return { accessToken, refreshToken };
};

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
        const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
        return `${req.ip}:${email}`;
    },
    validate: { keyGeneratorIpFallback: false },
    message: {
        success: false,
        message: "Too many login attempts. Please try again in 15 minutes.",
    },
});

const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many registration attempts. Please try again later.",
    },
});

const sanitizeUser = (user) => ({
    id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    userType: user.userType,
    phone: user.phone,
    specialization: user.specialization,
    experience: user.experience,
    licenseNumber: user.licenseNumber,
    onboardingCompleted: Boolean(user.onboardingCompleted),
    createdAt: user.createdAt,
});

const removeIncompleteUser = async (userId) => {
    try {
        await User.deleteOne({ _id: userId });
    } catch (error) {
        logger.error({ err: error, userId }, "Failed to remove user after profile creation failed");
    }
};

// POST /api/auth/register (public — patient, doctor, staff; admin cannot self-register)
router.post("/register", registerLimiter, validateBody(registerSchema), async (req, res) => {
    try {
        const {
            firstName,
            lastName,
            email,
            password,
            userType,
            phone,
            specialization,
            qualification,
            experience,
            licenseNumber,
            consultationFee,
        } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "User already exists with this email",
            });
        }

        const role = userType;

        const user = await User.create({
            firstName,
            lastName,
            email,
            password,
            userType: role,
            phone: phone || "",
            specialization: role === "doctor" ? specialization : "",
            experience: role === "doctor" ? experience : 0,
            licenseNumber: role === "doctor" ? licenseNumber : "",
            onboardingCompleted: false,
        });

        let doctorProfile = null;
        let staffProfile = null;
        try {
            if (role === "doctor") {
                doctorProfile = await Doctor.create({
                    userId: user._id,
                    specialization,
                    qualification: qualification || "MD",
                    licenseNumber,
                    experience,
                    department: specialization,
                    consultationFee: consultationFee ?? 100,
                    isAvailable: true,
                });
            } else if (role === "staff") {
                staffProfile = await Staff.create({
                    userId: user._id,
                    position: "Staff",
                    department: "General",
                    employeeId: `STF-${user._id.toString().slice(-8).toUpperCase()}`,
                    salary: 0,
                    hireDate: new Date(),
                    permissions: [],
                    role: "staff",
                });
            }
        } catch (profileError) {
            await removeIncompleteUser(user._id);
            throw profileError;
        }

        const { accessToken, refreshToken } = signTokens(user);
        res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

        res.status(201).json({
            success: true,
            message:
                role === "doctor"
                    ? "Doctor registered successfully"
                    : role === "staff"
                      ? "Staff registered successfully"
                      : "User registered successfully",
            token: accessToken,
            user: sanitizeUser(user),
            ...(doctorProfile && { doctorProfile }),
            ...(staffProfile && { staffProfile }),
        });
    } catch (error) {
        console.error("Auth register error:", error);
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "User or doctor license number already exists",
            });
        }
        res.status(500).json({
            success: false,
            message: "Server error during registration",
        });
    }
});

// POST /api/auth/admin/users (admin-only — create doctor or staff accounts)
router.post(
    "/admin/users",
    authenticate,
    authorize("admin"),
    validateBody(adminCreateAccountSchema),
    async (req, res) => {
        try {
            const {
                firstName,
                lastName,
                email,
                password,
                userType,
                phone,
                specialization,
                qualification,
                licenseNumber,
                experience,
                department,
                consultationFee,
                position,
                employeeId,
                salary,
                hireDate,
                permissions,
            } = req.body;

            const existingUser = await User.findOne({ email });
            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: "User already exists with this email",
                });
            }

            const user = await User.create({
                firstName,
                lastName,
                email,
                password,
                userType,
                phone: phone || "",
                specialization: userType === "doctor" ? specialization : "",
                experience: userType === "doctor" ? experience : 0,
                licenseNumber: userType === "doctor" ? licenseNumber : "",
                onboardingCompleted: false,
            });

            let profile = null;
            try {
                if (userType === "doctor") {
                    profile = await Doctor.create({
                        userId: user._id,
                        specialization,
                        qualification: qualification || "MD",
                        licenseNumber,
                        experience,
                        department: department || specialization,
                        consultationFee: consultationFee ?? 100,
                        isAvailable: true,
                    });
                } else if (userType === "staff") {
                    profile = await Staff.create({
                        userId: user._id,
                        position,
                        department,
                        employeeId,
                        salary,
                        hireDate: new Date(hireDate),
                        permissions: permissions || [],
                        role: "staff",
                    });
                }
            } catch (profileError) {
                await removeIncompleteUser(user._id);
                throw profileError;
            }

            res.status(201).json({
                success: true,
                message: `${userType === "doctor" ? "Doctor" : "Staff"} account created successfully`,
                user: sanitizeUser(user),
                profile,
            });
        } catch (error) {
            console.error("Admin create account error:", error);
            if (error.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "User, license number, or employee ID already exists",
                });
            }
            res.status(500).json({
                success: false,
                message: "Server error during account creation",
            });
        }
    }
);

// POST /api/auth/login (public, rate-limited per IP+email)
router.post("/login", loginLimiter, validateBody(loginSchema), async (req, res) => {
    try {
        const { email, password, userType } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        if (userType && user.userType !== userType) {
            return res.status(403).json({
                success: false,
                message: `Role mismatch: this account is registered as '${user.userType}', not '${userType}'.`,
            });
        }

        let doctorProfile = null;
        if (user.userType === "doctor") {
            doctorProfile = await Doctor.findOne({ userId: user._id }).populate(
                "userId",
                "firstName lastName email phone"
            );
        }

        const { accessToken, refreshToken } = signTokens(user);
        res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

        res.json({
            success: true,
            message: "Login successful",
            token: accessToken,
            user: sanitizeUser(user),
            doctorProfile,
        });
    } catch (error) {
        console.error("Auth login error:", error);
        res.status(500).json({
            success: false,
            message: "Server error during login",
        });
    }
});

// POST /api/auth/refresh - Issue a new short-lived access token from httpOnly refresh cookie
router.post("/refresh", async (req, res) => {
    try {
        const refreshToken = getCookie(req, REFRESH_COOKIE_NAME);
        if (!refreshToken) {
            return res.status(401).json({
                success: false,
                message: "No refresh token provided",
            });
        }

        let decoded;
        try {
            decoded = jwt.verify(refreshToken, getJwtSecret());
        } catch {
            res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/auth" });
            return res.status(401).json({
                success: false,
                message: "Invalid or expired refresh token",
            });
        }

        if (decoded.type !== "refresh") {
            return res.status(401).json({
                success: false,
                message: "Invalid refresh token",
            });
        }

        const user = await User.findById(decoded.userId).select("-password");
        if (!user) {
            res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/auth" });
            return res.status(401).json({
                success: false,
                message: "User not found",
            });
        }

        const tokens = signTokens(user);
        res.cookie(REFRESH_COOKIE_NAME, tokens.refreshToken, getRefreshCookieOptions());

        res.json({
            success: true,
            token: tokens.accessToken,
            user: sanitizeUser(user),
        });
    } catch (error) {
        console.error("Auth refresh error:", error);
        res.status(500).json({
            success: false,
            message: "Server error during token refresh",
        });
    }
});

// POST /api/auth/logout - Clear refresh cookie
router.post("/logout", (req, res) => {
    res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/auth" });
    res.json({
        success: true,
        message: "Logged out successfully",
    });
});

// GET /api/auth/me (authenticated)
router.get("/me", authenticate, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select("-password");
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        let doctorProfile = null;
        if (user.userType === "doctor") {
            doctorProfile = await Doctor.findOne({ userId: user._id }).populate(
                "userId",
                "firstName lastName email phone"
            );
        }

        res.json({
            success: true,
            user: sanitizeUser(user),
            doctorProfile,
        });
    } catch (error) {
        console.error("Auth me error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching current user",
        });
    }
});

// POST /api/auth/forgot-password - Never reveals whether the email exists
router.post("/forgot-password", validateBody(forgotPasswordSchema), async (req, res) => {
    const genericMessage =
        "If an account with that email exists, a password reset link has been sent.";
    try {
        const user = await User.findOne({ email: req.body.email });
        if (user) {
            const rawToken = generateRandomToken();
            user.passwordResetToken = hashToken(rawToken);
            user.passwordResetExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
            await user.save({ validateBeforeSave: false });

            const resetUrl = `${getFrontendUrl()}/reset-password/${rawToken}`;
            try {
                await sendEmail({
                    to: user.email,
                    subject: "Reset your MediCare+ password",
                    text: `Hello ${user.firstName},\n\nReset your password by visiting:\n${resetUrl}\n\nThis link expires in 1 hour. If you did not request this, ignore this email.`,
                    html: `<p>Hello ${user.firstName},</p><p>Reset your password by clicking <a href="${resetUrl}">here</a>.</p><p>This link expires in 1 hour.</p>`,
                });
            } catch (mailError) {
                console.error("Failed to send password reset email:", mailError);
            }
        }

        res.json({ success: true, message: genericMessage });
    } catch (error) {
        console.error("Forgot password error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while processing password reset request",
        });
    }
});

// POST /api/auth/reset-password
router.post("/reset-password", validateBody(resetPasswordSchema), async (req, res) => {
    try {
        const hashed = hashToken(req.body.token);
        const user = await User.findOne({
            passwordResetToken: hashed,
            passwordResetExpires: { $gt: new Date() },
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired password reset token",
            });
        }

        user.password = req.body.password;
        user.passwordResetToken = null;
        user.passwordResetExpires = null;
        await user.save();

        res.json({
            success: true,
            message: "Password reset successfully. You can now log in with your new password.",
        });
    } catch (error) {
        console.error("Reset password error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while resetting password",
        });
    }
});

// POST /api/auth/onboarding/complete (authenticated)
router.post("/onboarding/complete", authenticate, async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.user.userId,
            { onboardingCompleted: true },
            { new: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        res.json({
            success: true,
            message: "Onboarding completed",
            user: sanitizeUser(user),
        });
    } catch (error) {
        console.error("Onboarding complete error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while updating onboarding status",
        });
    }
});

// DELETE /api/auth/account (authenticated — requires current password)
router.delete("/account", authenticate, validateBody(deleteAccountSchema), async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const isMatch = await user.comparePassword(req.body.password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Incorrect password. Account was not deleted.",
            });
        }

        // Remove/clean up related data
        await Patient.deleteOne({ userId: user._id });
        const doctorProfile = await Doctor.findOne({ userId: user._id });
        if (doctorProfile) {
            await Appointment.deleteMany({ doctorId: doctorProfile._id });
            await Doctor.deleteOne({ _id: doctorProfile._id });
        }
        await Staff.deleteOne({ userId: user._id });
        await Appointment.deleteMany({ patientId: user._id });
        await User.deleteOne({ _id: user._id });

        res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/auth" });
        res.json({
            success: true,
            message: "Your account and related data have been deleted.",
        });
    } catch (error) {
        console.error("Delete account error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while deleting account",
        });
    }
});

module.exports = router;
