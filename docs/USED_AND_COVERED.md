# What was used and what is covered

## Part 1 – What I found in your `sece_int` project (PulseWorks AI)

**What it is:** a MERN task-management app with shared workspaces, real-time updates, image attachments and an AI summariser.

| Area | What it uses |
|---|---|
| Backend | Node, Express 5, Mongoose, JWT (`jsonwebtoken`), `bcrypt`, `socket.io`, `winston` + `morgan`, `express-rate-limit`, `multer` + Cloudinary (uploads), Google Gemini (`@google/genai`) |
| Models | `User`, `Task`, `Workspace`, `WorkspaceUserMapping` |
| Routes | `/api/auth`, `/api/tasks`, `/api/workspaces`, `/api/ai`, `/api/users` (demo) |
| Sockets | JWT-authenticated Socket.IO with workspace rooms |
| Frontend | React 19, Vite, Tailwind 4, React Router, React Hook Form + Zod, Axios, socket.io-client |
| DevOps | Dockerfiles, nginx reverse proxy for `/api` and `/socket.io`, `compose.yaml`, Render deployment, Postman collection |
| Tests | Jest + Supertest + mongodb-memory-server |

### Things worth fixing in `sece_int`

I read only the key names in your `.env` files; I did not use or copy any values.

1. **Real `.env` files were inside the zip** (root and `backend/`). They are git-ignored on `main`, so GitHub is fine, but anyone you send the zip to receives your MongoDB, JWT, Cloudinary and Gemini credentials. **Rotate those four secrets** since they have left your machine.
2. **A past `backend/.env` is stored in local Git refs.** Commit `9ff56ca1` (under `refs/agents/…` and `refs/codex/…`, created by the AI-agent checkpoints) contains it. It is on no branch and not on the remote, but `git push --all` or `--mirror` would publish it. Delete those refs (`git for-each-ref`, then `git update-ref -d <ref>`) and run `git gc --prune=now`.
3. `backend/combined.log` and `error.log` ship in the zip. They are ignored by Git but can hold request data.
4. `app.use(cors())` allows every origin on HTTP; `CORS_ORIGIN` is applied only to Socket.IO.
5. No `helmet`, no JSON body size limit, no backend schema validation on register (only a length check), and no rate limit on login.
6. `/api/users` is mounted **without authentication** and is an in-memory demo list that anyone can read and delete from.
7. `GET /` returns a hard-coded name; the compose container is named `pulseworks-fronend` (typo); `compose.yaml` has no MongoDB service; the backend container runs as root.
8. The JWT is kept in `localStorage` (readable by any XSS bug).

## Part 2 – What TicketFlow uses (same structure, hardened)

| Original | TicketFlow |
|---|---|
| Task, Workspace models | **Event, Booking** models |
| Tasks CRUD | **Events** browse/search/admin-create |
| Workspace sharing | **Bookings** (book, list mine, cancel) |
| Socket workspace rooms | Socket **event rooms** with live seat counts |
| Gemini AI route | Replaced by `/api/admin` stats |
| Cloudinary uploads | Not needed (removed, so no third-party keys) |
| Same stack | Express 5, Mongoose, JWT, bcrypt, Socket.IO, Winston, Morgan, rate-limit, Jest — plus **Helmet and Zod** |
| Same frontend | React 19, Vite, Tailwind 4, Router, RHF + Zod, Axios |
| Same DevOps | Docker, nginx, compose — plus **MongoDB service and GitHub Actions** |

## Part 3 – Security coverage

### Secrets kept out of Git
- `.gitignore` blocks `.env`, `.env.*`, `*.pem`, `*.key`, logs, `dist`, `node_modules`; only `*.env.example` is allowed.
- `.dockerignore` keeps env files out of images; compose injects values at runtime and uses `${VAR:?}` so it fails loudly if one is missing.
- `scripts/check-secrets.sh` + `.githooks/pre-commit` block staged env files, Mongo URLs with passwords, AWS/Google keys, private keys and `JWT_SECRET=…`-style assignments.
- GitHub Actions runs **gitleaks across the full history** on every push.
- Startup validation refuses a missing or short `JWT_SECRET`; error messages never print values.
- Logger redacts passwords, tokens, authorization headers and connection strings.
- MongoDB has no published port in compose.

### Application security
| Threat | Defence |
|---|---|
| Password theft | bcrypt, 12 rounds, hash never selected by default |
| Brute force | 10 auth attempts / 15 min / IP |
| User enumeration | Same error for unknown email and wrong password, plus timing equalisation |
| Token forgery | HS256 pinned; 1-hour expiry |
| Privilege escalation | Role forced to `user` on register; strict schema rejects a `role` field; admin only via seed script |
| NoSQL injection | `$`/`.` keys rejected; Zod validation on everything |
| Regex DoS | Search text escaped |
| Overbooking | Atomic conditional seat decrement |
| Double refund | Status-guarded cancel |
| Price tampering | Price computed on the server only |
| IDOR | Bookings filtered by owner inside the query |
| XSS / clickjacking | React escaping, Helmet, nginx CSP, `X-Frame-Options: DENY` |
| Info leaks | No stack traces, `x-powered-by` removed |
| Abuse / large bodies | 10 KB JSON limit, per-user booking limit |
| Container escape | Non-root user in backend image |

## Part 4 – What I actually verified (and what I did not)

**Verified in this session**
- Backend: **14 tests pass** (`env.test.js`, `security.test.js`), covering config validation, 401/403 handling, wrong-algorithm tokens, operator injection, role escalation, weak passwords, body size and seat limits.
- The server **refuses to start** with a weak `JWT_SECRET` and does not print the value.
- Frontend: `npm run build` succeeds.
- Secret guard: blocks forced `.env`, a Mongo URL with password, a quoted `JWT_SECRET`, and an AWS key; passes `process.env.X` usage, `<placeholder>` URLs and the whole clean project. (Run directly, because this sandbox disables Git hooks.)
- `npm audit` on backend production dependencies: 0 vulnerabilities.

**Not verified, so please run these yourself**
- `booking.test.js` (the concurrency/no-overbooking test) needs a MongoDB binary download that this sandbox blocks. The logic is atomic by design, but run `npm test` locally to confirm.
- Docker / `docker compose up` was not run.
- No end-to-end run against a real MongoDB, and no browser testing of the UI or live seat updates.
- `npm audit` on the frontend reports a `ws` advisory through `socket.io-client`. `ws` is a Node library and browsers use their native WebSocket, so it should not affect the bundle, but no fixed version was available; re-check later with `npm audit`.

## Part 5 – Known limits
- Token in `localStorage` (same as the original). Stricter option: `httpOnly` cookie + CSRF protection.
- No payments or hold-then-pay expiry: bookings confirm immediately.
- No email verification, password reset or account lockout beyond rate limits.
- No numbered seat map; seats are a counted quantity per event.
