# FRONTEND MASTER PROMPT – TicketFlow (Ticket Booking UI)

Paste everything below into your AI builder (Antigravity, Cursor, Claude Code, etc.).

---

You are a senior React engineer. Build the **frontend only** of **TicketFlow**, a ticket booking website, using the same structure and conventions as the PulseWorks AI frontend (React + Vite + Tailwind + React Router + React Hook Form + Zod + Axios + Socket.IO client). The backend already exists (see the API table). Produce complete runnable code.

## 1. Stack

React 19, Vite, React Router (`react-router`), Tailwind CSS 4 via `@tailwindcss/vite`, `react-hook-form` + `@hookform/resolvers` + `zod`, `axios`, `socket.io-client`. Plain JavaScript (JSX).

## 2. Structure

```
frontend/
  Dockerfile  nginx.conf  .dockerignore  .gitignore  .env.example
  index.html  vite.config.js  public/favicon.svg
  src/
    main.jsx  index.css  config.js  api.js  auth.js  socket.js
    components/  Navbar.jsx  EventCard.jsx  ProtectedRoute.jsx
    layout/      PublicLayout.jsx  AppLayout.jsx
    pages/       Login.jsx  Register.jsx  Events.jsx  EventDetails.jsx  MyBookings.jsx  Admin.jsx
```

## 3. Routes

| Path | Page | Guard |
|---|---|---|
| /login, /register | Login, Register | public (redirect to `/` if already logged in) |
| / | Events (browse) | logged in |
| /events/:id | EventDetails + booking | logged in |
| /bookings | MyBookings | logged in |
| /admin | Admin dashboard | logged in **and** role `admin` |

`ProtectedRoute` redirects to `/login` (saving the original location) and takes an optional `role` prop. State clearly in a comment that this is only a UI guard; the API enforces real authorization.

## 4. Pages and behaviour

- **Login / Register**: React Hook Form + Zod. Register: name, email, password (8+ chars with upper, lower, digit), confirm password. Show field errors and server errors in a `role="alert"` box. After login, store the session and return to the page the user came from.
- **Events**: debounced search box, category dropdown, event cards (title, venue, date, category chip, price in ₹, “N seats left” / “Sold out”), pagination. Seat counts update **live** through `event:seats-updated`; emit `event:watch` for visible events and `event:unwatch` on cleanup, and re-watch on socket reconnect.
- **EventDetails**: full details, live seat count with `aria-live="polite"`, seats selector (1 to min(6, seats left)), an *estimated* total (clearly estimated; the server decides the real price), “Book now” button with loading state, server errors such as “Only 2 seat(s) left.” On success go to `/bookings`.
- **MyBookings**: card per booking with reference code, event, date, seats, total, status badge, and a Cancel button (with `confirm()`) for confirmed bookings.
- **Admin**: stats tiles (users, events, bookings, revenue), “Create event” form (Zod validated, `datetime-local` converted to ISO), recent-bookings table.
- Every page needs loading, empty and error states. Fully responsive; keyboard accessible; labels on all inputs.

## 5. API layer

- `config.js`: `VITE_API_URL || "/"`, `VITE_SOCKET_URL || undefined`.
- `auth.js`: the **only** file touching `localStorage` (`ticketflowToken`, `ticketflowUser`), with `saveSession`, `clearSession`, `getToken`, `getUser`.
- `api.js`: axios instance with 15 s timeout; request interceptor adds `Authorization: Bearer <token>`; response interceptor clears the session and redirects to `/login` on a 401 (except for `/auth/` calls); `errorMessage(error, fallback)` helper that prefers the first validation error.
- `socket.js`: `io(url, { autoConnect:false })`, `connectSocket(token)` sets `socket.auth = { token }`, `disconnectSocket()`.
- `AppLayout` connects the socket once; logout disconnects it.

Backend endpoints used: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/events`, `GET /api/events/:id`, `POST /api/events`, `POST /api/bookings`, `GET /api/bookings/mine`, `PATCH /api/bookings/:id/cancel`, `GET /api/admin/stats`, `GET /api/admin/bookings`.

## 6. Security requirements

- **Never** hard-code secrets, API keys or URLs with credentials. Remember every `VITE_*` variable is public; say so in `.env.example`.
- Never render user text with `dangerouslySetInnerHTML`; rely on React escaping.
- Do not trust the client for money: show totals as estimates only.
- `nginx.conf` must set: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, a Content-Security-Policy (`default-src 'self'`, `connect-src 'self' ws: wss:`, `frame-ancestors 'none'`), `server_tokens off`, small `client_max_body_size`, proxy `/api/` and `/socket.io/` (with WebSocket upgrade headers) to `http://backend:3000`, and SPA fallback `try_files ... /index.html`.
- `.gitignore` / `.dockerignore` exclude `.env*` (except `.env.example`), `node_modules`, `dist`.
- Add a short note in the README that the token in `localStorage` is a trade-off and `httpOnly` cookies are the stricter option.

## 7. Design

Clean modern look: indigo primary (`indigo-600/700`), slate text, white cards with soft borders, rounded-xl, subtle hover on cards, emerald for availability and red for sold out. Sticky-looking top navbar with logo “🎟 TicketFlow”, links (Events, My bookings, Admin only for admins), user name and Log out.

## 8. Acceptance checklist

- [ ] `npm run build` succeeds with no errors
- [ ] Logged-out users cannot open `/`, `/bookings` or `/admin`
- [ ] A normal user is redirected away from `/admin`
- [ ] Booking in one browser updates the seat count in another without refresh
- [ ] No secret appears in the built `dist/` files or in Git

Deliver: all files with full code, then the commands to install, run in dev, build, and run via Docker.
