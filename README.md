# SkillSwap — Peer-to-Peer Learning Platform

![React](https://img.shields.io/badge/React-Frontend-61DAFB) ![Node.js](https://img.shields.io/badge/Node.js-Backend-339933) ![MySQL](https://img.shields.io/badge/MySQL-Database-4479A1) ![Socket.IO](https://img.shields.io/badge/Socket.IO-Realtime-black)

A modern marketplace for peer-to-peer mentorship with real-time chat, credit-based booking, and mentor discovery. (Peer-to-Peer Learning & Mentorship)

## Core features
- User authentication (JWT in HTTP-only cookies)
- Skill marketplace (search + filter)
- Mentor availability (time slots) + booking (double-booking prevention)
- Credit-based economy (credits spent on booking, credits earned on completion)
- Real-time 1-to-1 chat after booking (Socket.io)
- Ratings & reviews after completion

Project split:
- `backend/` Node.js + Express + MySQL + Socket.io
- `frontend/` React UI with interactive booking + real-time chat

## Technology stack
- **Frontend:** React JS, Fetch API (Axios compatible)
- **Backend:** Node.js, Express.js, MySQL, Socket.io
- **Security:** JWT Authentication, bcrypt Password Hashing, HTTP-only Cookies

## ⚡ Quick Start (5 Minutes)

**→ See [SETUP_GUIDE.md](SETUP_GUIDE.md) for complete step-by-step instructions with troubleshooting.**

### TL;DR:

```bash
# Terminal 1 - Backend
cd backend
npm install
npm start

# Terminal 2 - Frontend
cd frontend
npm install
npm run dev

# Open http://localhost:5173
# Login: alice@mentor.dev / Mentor@123
```

**Before running:** Ensure MySQL is running and database exists:
```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS skillswap;"
mysql -u root -p skillswap < backend/sql/schema.sql
```

---

## ✅ What's Fixed

The documented implementation includes:

- ✅ **Missing authentication endpoints added**: `/api/auth/me`, `/api/auth/logout`
- ✅ **Database schema optimized**: All tables with proper foreign keys & indexes
- ✅ **Demo data seeded automatically**: 2 mentors, 1 learner, time slots, sample chat
- ✅ **Transaction safety**: Double-booking prevention via MySQL locking
- ✅ **Real-time chat working**: Socket.io configured with authentication
- ✅ **HTTP-only JWT cookies**: Reduces direct JavaScript access to tokens
- ✅ **Credit system**: Deduction on booking, earning on completion
- ✅ **Comprehensive documentation**: Setup guide + API reference

---

## Database Setup

1. **Create database:**
   ```bash
   mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS skillswap;"
   ```

2. **Import schema:**
   ```bash
   mysql -u root -p skillswap < backend/sql/schema.sql
   ```

3. **Verify .env credentials** in `backend/.env`:
   ```
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=skillswap
   ```

## Backend Setup

1. Navigate to backend:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the server:
   ```bash
   npm start
   ```

   You should see: `[backend] MySQL connected` and `[backend] demo data seeded`

## Frontend Setup

1. Navigate to frontend (new terminal):
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start Vite dev server:
   ```bash
   npm run dev
   ```

   Opens automatically or visit: http://localhost:5173

**How it works:** Vite proxies `/api` and `/socket.io` to your backend (see `frontend/vite.config.js`), so HTTP-only cookies work correctly.

## API routes (REST)
- Auth: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`
- Skills: `/api/skills/me`, `/api/skills/search`
- Mentors: `/api/mentors`
- Time slots: `/api/timeslots` (create), `/api/timeslots/mentor/:mentorId` (list available)
- Booking: `/api/bookings`
- Sessions: `/api/sessions/me`, `/api/sessions/:id/complete`
- Reviews: `/api/reviews`
- Chat history: `/api/chat/:sessionId/messages`

## Socket.io events
- Client -> Server: `session:join`, `message:send`
- Server -> Client: `session:joined` (optional), `message:new`

## File map (what each file does)

### `backend/` (server-side)
- `backend/src/index.js`: Express app + Socket.io server bootstrap, REST route wiring, CORS/cookies.
- `backend/src/socket.js`: Socket.io authentication + session join validation + message persistence/broadcast.
- `backend/src/db/pool.js`: MySQL connection pool.
- `backend/src/utils/loadEnv.js`: lightweight `.env` loader.
- `backend/src/middleware/auth.js`: JWT verification middleware (token from HTTP-only cookie).
- `backend/src/routes/auth.js`: register/login/logout/me (JWT in cookies, bcrypt hashing).
- `backend/src/routes/skills.js`: save “offers/learns” and search skills.
- `backend/src/routes/mentors.js`: marketplace mentors list with avg rating + availability slots.
- `backend/src/routes/timeslots.js`: create mentor time slots + list mentor available slots.
- `backend/src/routes/bookings.js`: transaction-based booking workflow (prevent double booking + deduct credits + create session).
- `backend/src/routes/sessions.js`: list my sessions + mentor session completion (adds credits).
- `backend/src/routes/reviews.js`: submit rating/review once per completed session.
- `backend/src/routes/chat.js`: load chat history for a session (enforces session membership).

### `frontend/` (client-side)
- `frontend/src/main.jsx`: React entry.
- `frontend/src/App.jsx`: main UI (auth, marketplace, booking modal, sessions list, rating, real-time chat).
- `frontend/src/api.js`: helper for `fetch` calls with `credentials: 'include'`.
- `frontend/src/styles.css`: “beautiful interactive” UI styling (glass cards, modals, chat bubbles, animations).

