const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const mongoSanitize = require("express-mongo-sanitize");
const rateLimit = require("express-rate-limit");
const pinoHttp = require("pino-http");
const { getJwtSecret, getAllowedOrigins } = require("./config/env");
const logger = require("./config/logger");
const { Sentry, initSentry } = require("./config/sentry");

// Fail fast if JWT_SECRET is missing or shorter than 32 characters
getJwtSecret();

const sentryEnabled = initSentry();

const authRoutes = require("./routes/auth");
const doctorRoutes = require("./routes/doctors");
const appointmentRoutes = require("./routes/appointments");
const userRoutes = require("./routes/users");
const patientRoutes = require("./routes/patientRoutes");
const staffRoutes = require("./routes/staff");

const app = express();

// Structured request logging (redacts auth headers, cookies, passwords, tokens)
app.use(
    pinoHttp({
        logger,
        autoLogging: {
            ignore: (req) => req.url === "/health",
        },
    })
);

// Security headers
app.use(helmet());

// Body parser with reasonable size limit
app.use(express.json({ limit: "100kb" }));

// Strip MongoDB operator injection ($ and .) from req.body, req.query, req.params
app.use(mongoSanitize());

// CORS restricted to ALLOWED_ORIGINS env variable
const allowedOrigins = getAllowedOrigins();
app.use(
    cors({
        origin: (origin, callback) => {
            // Allow non-browser requests with no Origin header (e.g., curl, server-to-server)
            if (!origin) return callback(null, true);
            if (allowedOrigins.includes(origin)) {
                return callback(null, origin);
            }
            return callback(new Error("Not allowed by CORS"));
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
    })
);

// General API rate limit: 100 requests per 15 minutes (login has its own stricter limiter)
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => (req.originalUrl || req.path || "").startsWith("/api/auth/login"),
    message: {
        success: false,
        message: "Too many requests. Please try again later.",
    },
});
app.use("/api", apiLimiter);

// Mount API routers (no try/catch so errors fail loudly)
app.use("/api/auth", authRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/users", userRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/staff", staffRoutes);

// Basic info routes
app.get("/", (req, res) => {
    res.json({
        message: "MediCare+ API Server is running!",
        timestamp: new Date().toISOString(),
    });
});

// Health endpoint verifying MongoDB connectivity
app.get("/health", (req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    res.status(dbConnected ? 200 : 503).json({
        status: dbConnected ? "OK" : "Degraded",
        database: dbConnected ? "Connected" : "Disconnected",
        timestamp: new Date().toISOString(),
    });
});

app.get("/api", (req, res) => {
    res.json({
        message: "Backend API is working!",
        version: "1.0.0",
        endpoints: {
            auth: "/api/auth",
            login: "POST /api/auth/login",
            register: "POST /api/auth/register",
            adminCreateAccount: "POST /api/auth/admin/users",
            me: "GET /api/auth/me",
            doctors: "/api/doctors",
            appointments: "/api/appointments",
            users: "/api/users",
            patients: "/api/patients",
            staff: "/api/staff",
            health: "GET /health",
        },
    });
});

// Sentry error handler (only active when SENTRY_DSN is configured)
if (sentryEnabled) {
    Sentry.setupExpressErrorHandler(app);
}

// Handle CORS and unexpected errors cleanly
app.use((err, req, res, next) => {
    if (err && err.message === "Not allowed by CORS") {
        return res.status(403).json({
            success: false,
            message: "Origin not allowed by CORS policy",
        });
    }
    logger.error({ err }, "Unhandled server error");
    return res.status(500).json({
        success: false,
        message: "Internal server error",
    });
});

const startServer = async () => {
    const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/MediCareDB";
    const PORT = process.env.PORT || 8080;

    try {
        await mongoose.connect(MONGODB_URI);
    } catch (err) {
        logger.fatal({ err }, "MongoDB connection error; server will not start");
        process.exitCode = 1;
        return;
    }

    logger.info("Connected to MongoDB");
    app.listen(PORT, () => {
        logger.info({ port: PORT }, "MediCare+ server started");
    });
};

if (require.main === module) {
    startServer();
}

module.exports = app;
