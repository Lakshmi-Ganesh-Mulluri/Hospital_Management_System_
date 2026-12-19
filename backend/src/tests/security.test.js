const assert = require("assert");
const { execFileSync } = require("child_process");
const path = require("path");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const request = require("supertest");

const TEST_SECRET = "test_secret_key_that_is_definitely_at_least_32_characters_long!";
process.env.JWT_SECRET = TEST_SECRET;
process.env.ALLOWED_ORIGINS = "http://localhost:5173";

const User = require("../models/User");
const Doctor = require("../models/Doctor");
const Staff = require("../models/Staff");
const Patient = require("../models/Patient");
const Appointment = require("../models/Appointment");
const app = require("../server");

async function run() {
    console.log("Running HMS backend security & role auth tests...\n");

    // 1. Server refuses to start when JWT_SECRET is too short or missing
    const serverPath = path.join(__dirname, "..", "server.js");
    for (const badSecret of ["", "too_short_secret"]) {
        let failed = false;
        try {
            execFileSync(process.execPath, [serverPath], {
                env: { ...process.env, JWT_SECRET: badSecret },
                stdio: "pipe",
            });
        } catch (err) {
            failed = err.status !== 0 && err.stderr.toString().includes("JWT_SECRET");
        }
        assert.strictEqual(failed, true, `Expected server to reject JWT_SECRET="${badSecret}"`);
    }
    console.log("PASS: Server refuses to start with missing or short JWT_SECRET");

    // Save originals for stubbing Mongoose calls (no live MongoDB required)
    const origUserFindOne = User.findOne;
    const origUserFindById = User.findById;
    const origUserFind = User.find;
    const origUserCreate = User.create;
    const origDoctorCreate = Doctor.create;
    const origStaffCreate = Staff.create;
    const origPatientFindById = Patient.findById;
    const origDoctorFindOne = Doctor.findOne;
    const origDoctorFind = Doctor.find;
    const origDoctorFindById = Doctor.findById;
    const origDoctorFindOneAndUpdate = Doctor.findOneAndUpdate;
    const origAppointmentFindById = Appointment.findById;
    const origAppointmentFindOne = Appointment.findOne;
    const origAppointmentCreate = Appointment.create;
    const origAppointmentFind = Appointment.find;
    const origAppointmentExists = Appointment.exists;

    const userStore = new Map();
    const stubFindById = () => {
        User.findById = (id) => ({
            select: async () => userStore.get(String(id)) || null,
        });
    };
    stubFindById();

    try {
        // 2a. Doctor registration stores userType='doctor', creates Doctor profile, and signs doctor JWT
        let createdUserPayload = null;
        let createdDoctorPayload = null;
        let createdStaffPayload = null;
        User.findOne = async () => null;
        User.create = async (data) => {
            createdUserPayload = data;
            return {
                _id: new mongoose.Types.ObjectId(),
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                userType: data.userType,
                phone: data.phone || "",
                specialization: data.specialization || "",
                experience: data.experience || 0,
                licenseNumber: data.licenseNumber || "",
                onboardingCompleted: false,
                createdAt: new Date(),
            };
        };
        Doctor.create = async (data) => {
            createdDoctorPayload = data;
            return { _id: new mongoose.Types.ObjectId(), ...data };
        };
        Staff.create = async (data) => {
            createdStaffPayload = data;
            return { _id: new mongoose.Types.ObjectId(), ...data };
        };

        const docRegRes = await request(app)
            .post("/api/auth/register")
            .send({
                firstName: "Sarah",
                lastName: "Wilson",
                email: "sarah.doctor@example.com",
                password: "Password1",
                userType: "doctor",
                specialization: "Cardiology",
                licenseNumber: "MED-98765",
                experience: 8,
                phone: "5551234567",
            });

        assert.strictEqual(docRegRes.status, 201, `Expected 201, got ${docRegRes.status}: ${JSON.stringify(docRegRes.body)}`);
        assert.strictEqual(createdUserPayload.userType, "doctor", "DB userType must be doctor");
        assert.strictEqual(docRegRes.body.user.userType, "doctor", "Response userType must be doctor");
        assert.ok(createdDoctorPayload && createdDoctorPayload.licenseNumber === "MED-98765", "Doctor profile must be created");
        const docJwt = jwt.verify(docRegRes.body.token, TEST_SECRET);
        assert.strictEqual(docJwt.userType, "doctor", "JWT must contain userType='doctor'");
        assert.strictEqual(docRegRes.body.user.password, undefined, "Password must never be returned");
        assert.strictEqual(docRegRes.body.user.isEmailVerified, undefined, "isEmailVerified must be removed");
        console.log("PASS: Doctor registration stores 'doctor' role, creates Doctor profile, and signs doctor JWT");

        // 2b. Patient registration stores userType='patient'
        const patRegRes = await request(app)
            .post("/api/auth/register")
            .send({
                firstName: "Alice",
                lastName: "Smith",
                email: "alice@example.com",
                password: "Password1",
                userType: "patient",
                phone: "5551234567",
            });
        assert.strictEqual(patRegRes.status, 201);
        assert.strictEqual(createdUserPayload.userType, "patient");
        assert.strictEqual(patRegRes.body.user.userType, "patient");
        console.log("PASS: Patient registration stores 'patient' role");

        // 2b-2. Staff registration stores userType='staff'
        const staffRegRes = await request(app)
            .post("/api/auth/register")
            .send({
                firstName: "Sam",
                lastName: "Staff",
                email: "sam.staff@example.com",
                password: "Password1",
                userType: "staff",
                phone: "5551234567",
            });
        assert.strictEqual(staffRegRes.status, 201);
        assert.strictEqual(createdUserPayload.userType, "staff");
        assert.strictEqual(staffRegRes.body.user.userType, "staff");
        assert.ok(createdStaffPayload && createdStaffPayload.userId, "Staff profile must be created");
        console.log("PASS: Staff registration stores 'staff' role");

        // 2c. Self-registration cannot escalate to admin
        const adminEscRes = await request(app)
            .post("/api/auth/register")
            .send({
                firstName: "Evil",
                lastName: "Admin",
                email: "evil@example.com",
                password: "Password1",
                userType: "admin",
            });
        assert.strictEqual(adminEscRes.status, 400, `Expected 400 for userType='admin', got ${adminEscRes.status}`);
        console.log("PASS: Self-registration rejects userType='admin'");

        // 2d. Login & /me preserve actual DB role for Doctor, Patient, Staff, and Admin, and reject role mismatches
        for (const roleCase of [
            { email: "doc@example.com", userType: "doctor" },
            { email: "pat@example.com", userType: "patient" },
            { email: "stf@example.com", userType: "staff" },
            { email: "adm@example.com", userType: "admin" },
        ]) {
            const uid = new mongoose.Types.ObjectId();
            const fakeUser = {
                _id: uid,
                firstName: "Test",
                lastName: roleCase.userType,
                email: roleCase.email,
                userType: roleCase.userType,
                phone: "",
                specialization: roleCase.userType === "doctor" ? "Neurology" : "",
                experience: roleCase.userType === "doctor" ? 5 : 0,
                licenseNumber: roleCase.userType === "doctor" ? "MED-111" : "",
                onboardingCompleted: true,
                createdAt: new Date(),
                comparePassword: async () => true,
            };

            User.findOne = async () => fakeUser;
            userStore.set(uid.toString(), fakeUser);
            stubFindById();
            Doctor.findOne = () => ({
                populate: async () => ({ _id: new mongoose.Types.ObjectId(), userId: uid, specialization: "Neurology" }),
            });

            const loginRes = await request(app)
                .post("/api/auth/login")
                .send({ email: roleCase.email, password: "Password1", userType: roleCase.userType });
            assert.strictEqual(loginRes.status, 200);
            assert.strictEqual(loginRes.body.user.userType, roleCase.userType);
            const decodedLogin = jwt.verify(loginRes.body.token, TEST_SECRET);
            assert.strictEqual(decodedLogin.userType, roleCase.userType);

            // Role mismatch must be rejected with 403 and no token
            const wrongRole = roleCase.userType === "doctor" ? "patient" : "doctor";
            const mismatchRes = await request(app)
                .post("/api/auth/login")
                .send({ email: roleCase.email, password: "Password1", userType: wrongRole });
            assert.strictEqual(mismatchRes.status, 403);
            assert.strictEqual(mismatchRes.body.success, false);
            assert.strictEqual(mismatchRes.body.token, undefined);

            const meRes = await request(app)
                .get("/api/auth/me")
                .set("Authorization", `Bearer ${loginRes.body.token}`);
            assert.strictEqual(meRes.status, 200);
            assert.strictEqual(meRes.body.user.userType, roleCase.userType);
        }
        // Forged JWT userType must not override the database role
        const realDoctorId = new mongoose.Types.ObjectId();
        userStore.set(realDoctorId.toString(), {
            _id: realDoctorId,
            firstName: "Real",
            lastName: "Doctor",
            email: "real.doctor@example.com",
            userType: "doctor",
            onboardingCompleted: true,
        });
        stubFindById();
        const forgedPatientToken = jwt.sign(
            { userId: realDoctorId.toString(), email: "real.doctor@example.com", userType: "patient", type: "access" },
            TEST_SECRET,
            { expiresIn: "1h" }
        );
        const forgedMeRes = await request(app)
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${forgedPatientToken}`);
        assert.strictEqual(forgedMeRes.status, 200);
        assert.strictEqual(forgedMeRes.body.user.userType, "doctor");
        console.log("PASS: Login and /api/auth/me preserve DB role for doctor, patient, staff, and admin, and reject role mismatches");
        console.log("PASS: Forged JWT userType is ignored in favor of the database role");

        // 3. Validation error shape check (weak password + invalid email)
        const badRegRes = await request(app)
            .post("/api/auth/register")
            .send({
                firstName: "",
                lastName: "Smith",
                email: "not-an-email",
                password: "short",
            });
        assert.strictEqual(badRegRes.status, 400);
        assert.strictEqual(badRegRes.body.success, false);
        assert.ok(Array.isArray(badRegRes.body.errors) && badRegRes.body.errors.length >= 2);
        assert.ok(badRegRes.body.errors.every((e) => e.field && e.message));
        console.log("PASS: Validation returns 400 with consistent { success:false, message, errors:[{field,message}] }");

        // 4. Patient cannot read another patient's appointment
        const patientAId = new mongoose.Types.ObjectId();
        const patientBId = new mongoose.Types.ObjectId();
        const appointmentId = new mongoose.Types.ObjectId();

        Appointment.findById = () => ({
            populate() { return this; },
            then(resolve, reject) {
                return Promise.resolve({
                    _id: appointmentId,
                    patientId: { _id: patientBId, firstName: "Bob", lastName: "Jones" },
                    doctorId: { _id: new mongoose.Types.ObjectId(), specialization: "Cardiology" },
                    status: "scheduled",
                }).then(resolve, reject);
            },
        });

        userStore.set(patientAId.toString(), {
            _id: patientAId,
            email: "alice@example.com",
            userType: "patient",
        });
        stubFindById();
        const patientAToken = jwt.sign(
            { userId: patientAId.toString(), email: "alice@example.com", userType: "patient" },
            TEST_SECRET,
            { expiresIn: "1h" }
        );

        const readOtherRes = await request(app)
            .get(`/api/appointments/${appointmentId.toString()}`)
            .set("Authorization", `Bearer ${patientAToken}`);

        assert.strictEqual(
            readOtherRes.status,
            403,
            `Expected 403 when reading another patient's appointment, got ${readOtherRes.status}: ${JSON.stringify(readOtherRes.body)}`
        );
        console.log("PASS: Patient A receives 403 when trying to read Patient B's appointment");

        // 4b. Role-based access control: patient cannot access /api/staff/dashboard, admin can access /api/users
        const staffBlockRes = await request(app)
            .get("/api/staff/dashboard")
            .set("Authorization", `Bearer ${patientAToken}`);
        assert.strictEqual(staffBlockRes.status, 403);

        User.find = () => ({ select: async () => [] });
        const adminId = new mongoose.Types.ObjectId();
        userStore.set(adminId.toString(), { _id: adminId, email: "adm@example.com", userType: "admin" });
        stubFindById();
        const adminToken = jwt.sign(
            { userId: adminId.toString(), email: "adm@example.com", userType: "admin" },
            TEST_SECRET,
            { expiresIn: "1h" }
        );
        const adminUsersRes = await request(app)
            .get("/api/users")
            .set("Authorization", `Bearer ${adminToken}`);
        assert.strictEqual(adminUsersRes.status, 200);
        console.log("PASS: Role-based access control blocks patient from staff routes and allows admin");

        // 5. Protected routes reject unauthenticated requests with 401
        for (const ep of ["/api/appointments", "/api/users", "/api/patients", "/api/staff", "/api/auth/me"]) {
            const r = await request(app).get(ep);
            assert.strictEqual(r.status, 401, `Expected 401 for unauthenticated GET ${ep}, got ${r.status}`);
        }
        console.log("PASS: Protected routes reject unauthenticated requests with 401");

        // 6. Invalid ObjectId param returns 400 with consistent errors shape
        const badIdRes = await request(app)
            .get("/api/appointments/not-an-objectid")
            .set("Authorization", `Bearer ${patientAToken}`);
        assert.strictEqual(badIdRes.status, 400);
        assert.strictEqual(badIdRes.body.success, false);
        assert.strictEqual(badIdRes.body.errors[0].field, "id");
        console.log("PASS: Invalid ObjectId route param returns 400 with field error");

        // 7. Rate limiter blocks 6th login attempt per IP+email
        User.findOne = async () => null;
        let lastStatus = 0;
        for (let i = 1; i <= 6; i++) {
            const lr = await request(app)
                .post("/api/auth/login")
                .send({ email: "ratelimit@example.com", password: "Password1" });
            lastStatus = lr.status;
        }
        assert.strictEqual(lastStatus, 429, `Expected 429 on 6th login attempt, got ${lastStatus}`);
        console.log("PASS: Login rate limiter returns 429 on 6th attempt per IP+email");

        // 8. Doctor availability & appointment booking checks
        let capturedDoctorFilter = null;
        Doctor.find = (filter) => {
            capturedDoctorFilter = filter;
            return {
                populate() { return this; },
                sort: async () => [],
            };
        };
        const availDocsRes = await request(app).get("/api/doctors?availableOnly=true");
        assert.strictEqual(availDocsRes.status, 200);
        assert.strictEqual(capturedDoctorFilter.isAvailable, true);
        console.log("PASS: GET /api/doctors?availableOnly=true filters for available doctors");

        // Patient cannot toggle doctor availability
        const patAvailRes = await request(app)
            .put("/api/doctors/availability")
            .set("Authorization", `Bearer ${patientAToken}`)
            .send({ isAvailable: false });
        assert.strictEqual(patAvailRes.status, 403);

        // Doctor can toggle availability
        const doctorUserId = new mongoose.Types.ObjectId();
        userStore.set(doctorUserId.toString(), {
            _id: doctorUserId,
            email: "sarah.doctor@example.com",
            userType: "doctor",
        });
        stubFindById();
        const doctorToken = jwt.sign(
            { userId: doctorUserId.toString(), email: "sarah.doctor@example.com", userType: "doctor" },
            TEST_SECRET,
            { expiresIn: "1h" }
        );
        Doctor.findOneAndUpdate = () => ({
            populate: async () => ({ _id: new mongoose.Types.ObjectId(), userId: doctorUserId, isAvailable: false }),
        });
        const docAvailRes = await request(app)
            .put("/api/doctors/availability")
            .set("Authorization", `Bearer ${doctorToken}`)
            .send({ isAvailable: false });
        assert.strictEqual(docAvailRes.status, 200);
        assert.strictEqual(docAvailRes.body.data.isAvailable, false);
        console.log("PASS: Doctor can toggle availability and patients are blocked (403)");

        // A doctor may read only patient profiles linked to that doctor's appointments
        const patientProfileId = new mongoose.Types.ObjectId();
        const patientOwnerId = new mongoose.Types.ObjectId();
        Patient.findById = () => ({
            populate: async () => ({
                _id: patientProfileId,
                userId: { _id: patientOwnerId, firstName: "Patient", lastName: "Example" },
            }),
        });
        Doctor.findOne = async () => ({ _id: new mongoose.Types.ObjectId(), userId: doctorUserId });
        Appointment.exists = async () => null;
        const unrelatedPatientRes = await request(app)
            .get(`/api/patients/${patientProfileId}`)
            .set("Authorization", `Bearer ${doctorToken}`);
        assert.strictEqual(unrelatedPatientRes.status, 403);

        Appointment.exists = async () => ({ _id: new mongoose.Types.ObjectId() });
        const relatedPatientRes = await request(app)
            .get(`/api/patients/${patientProfileId}`)
            .set("Authorization", `Bearer ${doctorToken}`);
        assert.strictEqual(relatedPatientRes.status, 200);
        console.log("PASS: Doctors can read patient profiles only when an appointment links them");

        // Booking with unavailable doctor returns 400
        const targetDoctorId = new mongoose.Types.ObjectId();
        Doctor.findById = async () => ({ _id: targetDoctorId, isAvailable: false, consultationFee: 120 });

        const bookUnavailRes = await request(app)
            .post("/api/appointments")
            .set("Authorization", `Bearer ${patientAToken}`)
            .send({
                doctorId: targetDoctorId.toString(),
                appointmentDate: "2027-01-10",
                timeSlot: "10:00",
                symptoms: "Checkup",
            });
        assert.strictEqual(bookUnavailRes.status, 400);
        console.log("PASS: Booking an unavailable doctor is rejected with 400");

        // Double booking same doctor + date + timeSlot returns 409
        Doctor.findById = async () => ({ _id: targetDoctorId, isAvailable: true, consultationFee: 120 });
        Appointment.findOne = async () => ({ _id: new mongoose.Types.ObjectId() });
        const doubleBookRes = await request(app)
            .post("/api/appointments")
            .set("Authorization", `Bearer ${patientAToken}`)
            .send({
                doctorId: targetDoctorId.toString(),
                appointmentDate: "2027-01-10",
                timeSlot: "10:00",
                symptoms: "Checkup",
            });
        assert.strictEqual(doubleBookRes.status, 409);
        console.log("PASS: Double-booking same doctor and slot is rejected with 409");

        // Booking available doctor & free slot succeeds (201)
        Appointment.findOne = async () => null;
        let createdAppointment = null;
        Appointment.create = async (data) => {
            createdAppointment = { _id: new mongoose.Types.ObjectId(), ...data };
            return createdAppointment;
        };
        Appointment.findById = () => ({
            populate() {
                return this;
            },
            then(resolve, reject) {
                return Promise.resolve(createdAppointment).then(resolve, reject);
            },
        });
        const bookOkRes = await request(app)
            .post("/api/appointments")
            .set("Authorization", `Bearer ${patientAToken}`)
            .send({
                doctorId: targetDoctorId.toString(),
                appointmentDate: "2027-01-10",
                timeSlot: "11:00",
                symptoms: "Checkup",
            });
        assert.strictEqual(bookOkRes.status, 201);
        assert.strictEqual(bookOkRes.body.data.consultationFee, 120);
        console.log("PASS: Booking an available doctor and open slot succeeds with 201");

        // 9. Email verification endpoints are removed, forgot-password & logout still work
        const verifyGoneRes = await request(app).get("/api/auth/verify-email/sometoken");
        assert.strictEqual(verifyGoneRes.status, 404);
        const resendGoneRes = await request(app)
            .post("/api/auth/resend-verification")
            .set("Authorization", `Bearer ${patientAToken}`);
        assert.strictEqual(resendGoneRes.status, 404);

        User.findOne = async () => null;
        const forgotRes = await request(app)
            .post("/api/auth/forgot-password")
            .send({ email: "anyone@example.com" });
        assert.strictEqual(forgotRes.status, 200);

        const logoutRes = await request(app).post("/api/auth/logout");
        assert.strictEqual(logoutRes.status, 200);
        console.log("PASS: Email verification routes removed (404); forgot-password and logout preserved (200)");

        console.log("\nAll security & role auth tests passed!");
    } finally {
        User.findOne = origUserFindOne;
        User.findById = origUserFindById;
        User.find = origUserFind;
        User.create = origUserCreate;
        Doctor.create = origDoctorCreate;
        Staff.create = origStaffCreate;
        Patient.findById = origPatientFindById;
        Doctor.findOne = origDoctorFindOne;
        Doctor.find = origDoctorFind;
        Doctor.findById = origDoctorFindById;
        Doctor.findOneAndUpdate = origDoctorFindOneAndUpdate;
        Appointment.findById = origAppointmentFindById;
        Appointment.findOne = origAppointmentFindOne;
        Appointment.create = origAppointmentCreate;
        Appointment.find = origAppointmentFind;
        Appointment.exists = origAppointmentExists;
    }
}

run().catch((err) => {
    console.error("TEST FAILED:", err);
    process.exit(1);
});
