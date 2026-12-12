# BACKEND MASTER PROMPT – TicketFlow (Ticket Booking / Reservation API)

Paste everything below into your AI builder (Antigravity, Cursor, Claude Code, etc.).

---

You are a senior Node.js backend engineer. Build the **backend only** of a secure ticket booking system called **TicketFlow**, using the same structure and style as the PulseWorks AI backend (Express + Mongoose + JWT + Socket.IO + Winston + Jest), but hardened for security. Produce complete, runnable code, not snippets.

## 1. Stack (use exactly this)

Node 22 (ES modules, `"type": "module"`), Express 5, Mongoose, bcrypt, jsonwebtoken, zod, helmet, cors, express-rate-limit, morgan, winston, socket.io. Dev: jest, supertest, mongodb-memory-server. Run with `node --env-file=.env`; no dotenv.

## 2. Folder structure

```
backend/
  Dockerfile  .dockerignore  .env.example  package.json
  scripts/seed-admin.js
  src/
    app.js  server.js
    config/       env.js  db.js  logger.js
    middlewares/  auth.js  validate.js  sanitize.js  rateLimit.js  errorHandler.js
    models/       User.js  Event.js  Booking.js
    routes/       auth.js  events.js  bookings.js  admin.js
    services/     bookingService.js
    sockets/      socketAuth.js  socket.js
    utils/        schemas.js  appError.js  asyncHandler.js
    test/         env.test.js  security.test.js  booking.test.js
```

`app.js` exports `createApp()` (no listening, so tests can import it). `server.js` connects to MongoDB, starts HTTP + Socket.IO, and handles SIGTERM/SIGINT gracefully.

## 3. Configuration and secrets (critical)

- **No credential may ever appear in source code or in Git.** Everything comes from environment variables.
- `config/env.js` validates `process.env` with zod at startup and **exits if invalid**: `MONGO_URI` required, `JWT_SECRET` ≥ 32 chars, `JWT_EXPIRES_IN` default `1h`, `CORS_ORIGIN` (comma-separated list), `BCRYPT_ROUNDS` 10–15 default 12, `PORT`, `HOST`, `NODE_ENV`. Error messages name the variable but never print its value.
- Provide `.env.example` with placeholders only. The real `.env` is git-ignored and docker-ignored.
- `logger.js`: Winston JSON logs to console and `logs/` (git-ignored); a redaction format masks any key matching password, secret, token, authorization, cookie, api key, mongo uri.

## 4. Data models

**User**: name (≤80), email (unique, lowercase), passwordHash (`select: false`), role `user|admin` (default `user`), timestamps.

**Event**: title, description, category (`movie|concert|sports|theatre|other`), venue, startsAt, price (≥0), totalSeats, availableSeats, status `published|cancelled`, createdBy (User). Indexes: `{startsAt, status}` and a text index on title/venue.

**Booking**: reference (unique, `TKT-` + 10 random hex chars via `crypto.randomBytes`), user, event, seats (1–6), unitPrice, totalPrice, status `confirmed|cancelled`, cancelledAt, timestamps. Indexes: `{user, createdAt}`, `{event, status}`.

## 5. API

| Method | Path | Access |
|---|---|---|
| GET | /api/health | public |
| POST | /api/auth/register | public, rate-limited |
| POST | /api/auth/login | public, rate-limited |
| GET | /api/auth/me | logged in |
| GET | /api/events (q, category, page, limit ≤ 50) | public |
| GET | /api/events/:id | public |
| POST | /api/events | admin |
| PATCH | /api/events/:id/cancel | admin |
| POST | /api/bookings | logged in, rate-limited |
| GET | /api/bookings/mine | logged in |
| GET | /api/bookings/:id | owner or admin |
| PATCH | /api/bookings/:id/cancel | owner or admin |
| GET | /api/admin/stats | admin (users, events, confirmed bookings, revenue) |
| GET | /api/admin/bookings | admin (latest 200, populated) |

## 6. Booking logic – must be race-condition safe

In `services/bookingService.js`:

1. **createBooking**: one atomic `Event.findOneAndUpdate({ _id, status:'published', startsAt:{$gt:now}, availableSeats:{$gte:seats} }, { $inc:{ availableSeats:-seats } }, { new:true })`. If it returns null, work out why and throw `AppError` 404 (no event), 409 (closed) or 409 (“Only N seat(s) left”). Then create the Booking; if creation fails, **give the seats back** with `$inc`.
2. Price is **always computed on the server** from the event document. Never accept a price or total from the client.
3. **cancelBooking**: `findOneAndUpdate({ _id, status:'confirmed', user }, { status:'cancelled', cancelledAt })` — the status guard makes double-cancel impossible — then `$inc` the seats back. Admins may cancel any booking.
4. After a booking or cancel, the route emits `event:seats-updated { eventId, availableSeats }` to the Socket.IO room `event:<id>`.

## 7. Security requirements (all mandatory)

- **Passwords**: bcrypt with configurable rounds; register schema requires 8–72 chars with upper, lower and digit.
- **Auth**: JWT HS256 only (`algorithms:['HS256']` on verify), payload `{userId, role}`, expiry from env. `requireAuth` and `requireRole(...roles)` middlewares.
- **No privilege escalation**: registration schema is `.strict()` and the role is forced to `user`. The first admin is created only by `scripts/seed-admin.js` from `ADMIN_EMAIL` / `ADMIN_PASSWORD` env vars (min 12 chars).
- **Login** returns the same message for unknown email and wrong password, and compares against a real dummy bcrypt hash when the user does not exist (timing-safe, prevents user enumeration).
- **Validation**: zod schemas for every body, query and params (ObjectId format check, `.strict()` objects). A `validate()` middleware replaces `req.body/query/params` with parsed data.
- **NoSQL injection**: middleware rejects any request key starting with `$` or containing `.`.
- **Regex safety**: escape user text before using it in a `$regex` search.
- **Headers/CORS**: `helmet()`, `x-powered-by` disabled, CORS limited to `CORS_ORIGIN`, same list for Socket.IO.
- **Limits**: `express.json({ limit:'10kb' })`; rate limits — API 300/15 min/IP, auth 10/15 min/IP, booking actions 20/10 min/user. `trust proxy` enabled in production.
- **Authorization (IDOR)**: users can only read/cancel their own bookings; filter by `user` in the query itself.
- **Errors**: central error handler; never return stack traces; map CastError → 400, duplicate key → 409, malformed JSON → 400, too large → 413, unknown → generic 500 (logged).
- **Sockets**: `socketAuth` verifies the JWT from `handshake.auth.token`; `event:watch` validates the ObjectId before joining a room.

## 8. Docker

Node 22 alpine, `npm ci --omit=dev`, run as the non-root `node` user, `HEALTHCHECK` on `/api/health`, no `.env` copied into the image.

## 9. Tests (Jest + Supertest)

- `env.test.js`: valid config OK; short JWT secret rejected; missing URI rejected; error text never contains the secret.
- `security.test.js` (no DB): health OK and no `x-powered-by`; 404 JSON; protected routes give 401; wrong-algorithm tokens rejected; normal user gets 403 on admin; `{ "$gt": "" }` login body → 400; registering with `role` → 400; weak password → 400; oversized body → 413; `seats: 50` → 400.
- `booking.test.js` (mongodb-memory-server): server-side price; 12 concurrent single-seat bookings on a 5-seat event → exactly 5 succeed; double cancel returns seats once; another user cannot cancel.

## 10. Acceptance checklist

- [ ] `npm test` passes
- [ ] Server refuses to start with a missing/weak `JWT_SECRET`
- [ ] `git grep -i "mongodb+srv\|secret"` finds only placeholders
- [ ] No `.env` or `logs/` tracked by Git
- [ ] Overbooking is impossible under concurrency
- [ ] Every admin route returns 403 for a normal user

Deliver: all files with full code, then the commands to install, seed the admin, run, and test.
