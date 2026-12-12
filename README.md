# 🎟 TicketFlow – Secure Ticket Booking System

A full-stack ticket reservation platform (events → seat booking → cancellation) with **live seat counts**, **role-based admin**, and **secrets kept out of Git by design**. Same project layout as the `sece_int` (PulseWorks AI) project: React + Vite frontend, Express + MongoDB backend, Socket.IO, Docker + nginx.

## Features

- Register / login with hashed passwords and short-lived JWTs
- Browse, search and filter upcoming events (pagination)
- Book 1–6 seats — **atomic seat reservation, no overbooking** even under concurrent requests
- Cancel a booking (seats return exactly once)
- **Live seat updates** to every open browser via Socket.IO
- Admin dashboard: create events, see revenue, users, all bookings
- Docker Compose: MongoDB (private network) + API + nginx-served SPA

## Project structure

```
ticketflow/
├── .env.example               # compose variables (copy to .env – never commit .env)
├── .gitignore  .dockerignore
├── compose.yaml               # mongodb + backend + frontend
├── .githooks/pre-commit       # blocks commits that contain secrets
├── scripts/check-secrets.sh   # the secret scanner used by the hook
├── .github/workflows/ci.yml   # gitleaks + npm audit + tests + build
├── docs/                      # prompts and analysis (see below)
├── backend/
│   ├── Dockerfile  .env.example  package.json
│   ├── scripts/seed-admin.js          # first admin, from env vars
│   └── src/
│       ├── app.js  server.js
│       ├── config/       env.js (validated), db.js, logger.js (redacting)
│       ├── middlewares/  auth, validate, sanitize, rateLimit, errorHandler
│       ├── models/       User, Event, Booking
│       ├── routes/       auth, events, bookings, admin
│       ├── services/     bookingService.js (atomic reserve / cancel)
│       ├── sockets/      socketAuth.js, socket.js
│       ├── utils/        schemas.js (zod), appError, asyncHandler
│       └── test/         env, security, booking tests
└── frontend/
    ├── Dockerfile  nginx.conf  .env.example  vite.config.js
    └── src/
        ├── main.jsx  api.js  auth.js  socket.js  config.js
        ├── components/   Navbar, EventCard, ProtectedRoute
        ├── layout/       PublicLayout, AppLayout
        └── pages/        Login, Register, Events, EventDetails, MyBookings, Admin
```

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, React Router, Tailwind CSS 4, React Hook Form + Zod, Axios, socket.io-client |
| Backend | Node 22, Express 5, Mongoose, JWT, bcrypt, Zod, Helmet, express-rate-limit, Socket.IO, Winston, Morgan |
| Database | MongoDB 7 |
| DevOps | Docker, Docker Compose, nginx, GitHub Actions, gitleaks |
| Testing | Jest, Supertest, mongodb-memory-server |

## Quick start (local, without Docker)

Requirements: Node 20+ and MongoDB running locally (or an Atlas URI).

```bash
# 1. Backend
cd backend
cp .env.example .env
# edit .env: set JWT_SECRET (32+ chars) – generate one with:
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
npm install
npm run seed:admin      # creates the first admin from ADMIN_* in .env
npm run dev             # http://localhost:3000

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env    # optional – defaults work with the Vite proxy
npm install
npm run dev             # http://localhost:5173
```

## Run with Docker

```bash
cp .env.example .env      # then fill in real values
docker compose up --build
# App: http://localhost:8080
```

To create the admin inside Docker, run `npm run seed:admin` from your machine against the same database, or temporarily exec into the backend container with `ADMIN_EMAIL` / `ADMIN_PASSWORD` set.

## Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `MONGO_URI` | backend | MongoDB connection string |
| `JWT_SECRET` | backend | Signing key – **≥ 32 chars or the server will not start** |
| `JWT_EXPIRES_IN` | backend | Token lifetime (default `1h`) |
| `CORS_ORIGIN` | backend | Comma-separated allowed browser origins |
| `BCRYPT_ROUNDS` | backend | Password hash cost (default 12) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | backend | Used only by `seed:admin` |
| `MONGO_ROOT_USER`, `MONGO_ROOT_PASSWORD` | compose | Database container credentials |
| `VITE_*` | frontend | **Public** – never put secrets here |

## API

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | – | Health check |
| POST | `/api/auth/register` | – | Create account (always role `user`) |
| POST | `/api/auth/login` | – | Returns `{ token, user }` |
| GET | `/api/auth/me` | user | Current user |
| GET | `/api/events?q=&category=&page=&limit=` | – | List upcoming events |
| GET | `/api/events/:id` | – | Event details |
| POST | `/api/events` | admin | Create event |
| PATCH | `/api/events/:id/cancel` | admin | Cancel an event |
| POST | `/api/bookings` | user | `{ eventId, seats }` – book seats |
| GET | `/api/bookings/mine` | user | My bookings |
| GET | `/api/bookings/:id` | user/admin | One booking (owner or admin only) |
| PATCH | `/api/bookings/:id/cancel` | user/admin | Cancel a booking |
| GET | `/api/admin/stats` | admin | Totals and revenue |
| GET | `/api/admin/bookings` | admin | Latest 200 bookings |

**Socket.IO** (JWT in `auth.token`): client emits `event:watch` / `event:unwatch` with an event id; server emits `event:seats-updated { eventId, availableSeats }`.

## Security – keeping secrets out of Git

1. `.gitignore` excludes `.env`, `.env.*`, keys, logs, `dist`, `node_modules` (only `*.env.example` is allowed).
2. `.dockerignore` keeps env files out of images; secrets are injected at runtime by Compose.
3. **Pre-commit hook** blocks real env files and secret-looking strings. Enable once per clone:
   ```bash
   git config core.hooksPath .githooks
   ```
4. **CI** runs gitleaks over the whole history on every push.
5. The server validates its config at startup and refuses weak or missing secrets.
6. Logs redact passwords, tokens and connection strings.

**If a secret is ever committed:** rotate it immediately (changing the file is not enough, Git history keeps it), then remove it from history with `git filter-repo`.

Other protections: bcrypt (12 rounds), pinned JWT algorithm, Helmet headers, locked-down CORS, 10 KB body limit, strict Zod validation, NoSQL-operator blocking, login/register/booking rate limits, user-enumeration-safe login, server-side pricing, owner-only booking access, non-root Docker user, private MongoDB network, nginx CSP headers. See `docs/USED_AND_COVERED.md` for the full list and what was verified.

## Tests

```bash
cd backend && npm test
```
`security.test.js` and `env.test.js` need no database. `booking.test.js` uses mongodb-memory-server (downloads a MongoDB binary on first run) to prove concurrent bookings never oversell.

## Documents in `docs/`

- `FRONTEND_PROMPT.md` – master prompt to rebuild the frontend with an AI builder
- `BACKEND_PROMPT.md` – master prompt to rebuild the backend
- `USED_AND_COVERED.md` – analysis of `sece_int`, everything used here, and what is / isn't verified

## Known limits

- The JWT lives in `localStorage` (same pattern as the original project). It is readable by any XSS bug; the nginx CSP reduces that risk. For higher security move to an `httpOnly` cookie plus CSRF protection.
- Payments are not implemented; bookings are confirmed immediately. Add a payment gateway (and a `pending` state with expiry) before charging real money.
