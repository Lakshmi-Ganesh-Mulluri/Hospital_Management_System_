# MediCare+ Hospital Management System (HMS)

Full-stack Hospital Management System built with **React 19 + Vite + Tailwind CSS** (`frontend/`) and **Express + MongoDB/Mongoose 8** (`backend/`).

## Quick Start

### 1. Start MongoDB

```bash
docker compose up -d
```

This starts MongoDB 7 with a persistent named volume (`mongo_data`).

### 2. Configure Environment Variables

Copy the example env files and fill in real values:

```bash
cp backend/.env.example backend/src/.env
cp frontend/.env.example frontend/.env
```

Generate a strong `JWT_SECRET` (at least 32 characters; the server refuses to start otherwise):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Install Dependencies & Run

```bash
# Backend (http://localhost:8080)
npm --prefix backend install
npm --prefix backend run dev

# Frontend (http://localhost:5173)
npm --prefix frontend install
npm --prefix frontend run dev
```

## Environment Variables

### Backend (`backend/src/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string (default `mongodb://127.0.0.1:27017/MediCareDB`) |
| `JWT_SECRET` | Yes | Signing secret (**minimum 32 characters**; server exits on startup if invalid) |
| `PORT` | No | Server port (default `8080`) |
| `ALLOWED_ORIGINS` | Yes | Comma-separated allowed CORS origins (e.g. `http://localhost:5173`) |
| `FRONTEND_URL` | No | Base URL used in password reset links |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | No | Nodemailer SMTP config (links log to console in dev when omitted) |
| `SENTRY_DSN` | No | Sentry error tracking DSN (disabled when empty; scrubs bodies, tokens, health data) |
| `LOG_LEVEL` | No | Pino log level (`info`, `warn`, `error`, `debug`, `silent`) |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | No | Backend origin without `/api` (default `http://localhost:8080`) |
| `VITE_SENTRY_DSN` | No | Sentry browser DSN (disabled when empty; scrubs bodies, tokens, health data) |
| `VITE_ANALYTICS_ENABLED` | No | Set to `true` to enable consent-gated Plausible analytics |
| `VITE_PLAUSIBLE_DOMAIN` | No | Domain configured in Plausible |

## Scripts

| Command | Purpose |
| --- | --- |
| `npm --prefix backend start` | Start backend server (`node src/server.js`) |
| `npm --prefix backend run dev` | Start backend with `nodemon` |
| `node backend/src/tests/security.test.js` | Run backend security verification suite |
| `npm --prefix frontend run dev` | Start Vite dev server |
| `npm --prefix frontend run build` | Build production frontend bundle |
| `npm --prefix frontend run lint` | Lint frontend code |
| `./scripts/backup.sh` | Create timestamped gzip MongoDB backup (retains last 14) |

## Key Features & Endpoints

- **Auth**: `POST /api/auth/register` (public patient, doctor, and staff signup — **no email verification**), `POST /api/auth/login` (rate-limited, 15m access token + httpOnly refresh cookie; role is always taken from the database), `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/admin/users` (admin-only doctor/staff provisioning with extra profile fields), `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `POST /api/auth/onboarding/complete`, `DELETE /api/auth/account`
- **Resources**: `/api/doctors` (public listing, filter with `availableOnly=true` and `specialization`), `/api/appointments` (authenticated + ownership enforced; double-booking the same doctor/slot returns `409`), `/api/patients`, `/api/users`, `/api/staff`
- **Role dashboards**: patients → `/patient-dashboard`, doctors → `/doctor-dashboard`, staff → `/staff-dashboard`, admins → `/admin-dashboard`. Login always redirects using the account's stored `userType`, not the role selected on the form (a mismatch is rejected).
- **Health**: `GET /health` returns `200` (`database: "Connected"`) or `503` (`database: "Disconnected"`)

## Backups & Restore

See [scripts/restore.md](scripts/restore.md) for manual backups, restore instructions, cron / Docker Compose / GitHub Actions scheduling, and MongoDB Atlas backup settings.

## Deployment Checklist

- [ ] Set a unique 32+ character `JWT_SECRET` in production secrets.
- [ ] Set `NODE_ENV=production` so refresh cookies are marked `Secure`.
- [ ] Restrict `ALLOWED_ORIGINS` to your production HTTPS domain(s).
- [ ] Set `FRONTEND_URL` to your production HTTPS URL.
- [ ] Configure real SMTP credentials for password reset emails.
- [ ] Enable MongoDB Atlas Cloud Backup (or scheduled `./scripts/backup.sh`).
- [ ] Have qualified legal counsel review `/privacy` and `/terms`.
- [ ] Provision initial `admin` account directly in DB — public signup cannot create `admin` accounts.
- [ ] Public doctor signup creates a live Doctor profile (`isAvailable: true`) so patients can search and book immediately. Use `PUT /api/doctors/availability` to mark a physician unavailable.
- [ ] Configure `SENTRY_DSN` / `VITE_SENTRY_DSN` if error monitoring is desired.
- [ ] Monitor `GET /health` from your uptime checker / load balancer.
