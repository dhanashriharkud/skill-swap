# PPT Notes (SkillSwap)

## Slide: Project Name
SkillSwap — Peer-to-Peer Learning & Mentorship Platform

## Slide: What the App Does (Core Features)
- Authentication: secure registration + login
- Skill profiles: users add skills they offer and skills they want to learn
- Skill marketplace: search + filter mentors (rating + availability)
- Scheduling: mentors create time slots; learners can book available slots
- Booking + Credits: credits are deducted on booking (no double booking)
- Sessions: booking creates a session record
- Real-time Chat: 1-to-1 chat happens after booking
- Ratings & Reviews: learners can rate mentors after completion (one review per session)

## Slide: Technology Used (Only what’s in the PDF)
### Frontend
- React JS
- Fetch API


### Backend
- Node.js
- Express.js
- MySQL Database
- Socket.io

### Security
- JWT Authentication
- bcrypt Password Hashing
- HTTP-only Cookies

## Slide: How It Runs (End-to-End)
1. User registers / logs in.
2. JWT is stored in an HTTP-only cookie (browser can’t read it).
3. Users set their skill profile:
   - “Offers” (so other users can find them as mentors)
   - “Learns” (so they know what they want to book)
4. Mentors create availability:
   - add start/end time to time slots
5. Learners book:
   - backend checks slot availability (transaction) + verifies credit balance
   - credits are deducted, slot marked booked, session created
6. Chat:
   - client joins the session room with Socket.io
   - messages are broadcast instantly and also stored in MySQL
7. Completion + Review:
   - mentor marks session completed
   - mentor gets credits
   - learner can submit rating/comment once

## Slide: Backend Folder (What Each File Does)
- `backend/src/index.js`: starts Express, connects Socket.io, mounts REST routes.
- `backend/src/socket.js`: Socket.io auth + validates session membership + saves/broadcasts chat messages.
- `backend/src/db/pool.js`: MySQL connection pool.
- `backend/src/middleware/auth.js`: verifies JWT from HTTP-only cookies.
- `backend/src/routes/auth.js`: register/login/logout + `/me`.
- `backend/src/routes/skills.js`: save offers/learns and search skills.
- `backend/src/routes/mentors.js`: marketplace query for mentors + average ratings + availability.
- `backend/src/routes/timeslots.js`: create mentor time slots + list mentor available slots.
- `backend/src/routes/bookings.js`: booking workflow (credits + double-book prevention + session creation).
- `backend/src/routes/sessions.js`: list my sessions + mentor completion (adds credits).
- `backend/src/routes/reviews.js`: submit one review after completion.
- `backend/src/routes/chat.js`: load chat history for a session (enforces access).

## Slide: Frontend Folder (What Each File Does)
- `frontend/src/main.jsx`: React entry point.
- `frontend/src/App.jsx`: UI for auth, marketplace, booking modal, sessions list, rating, and real-time chat.
- `frontend/src/api.js`: Fetch wrapper that uses `credentials: 'include'` for cookie auth.
- `frontend/src/styles.css`: interactive “beautiful UI” styling (glass cards, modals, chat bubbles).

## Slide: Run Instructions (Short)
- Database: run `backend/sql/schema.sql` (and optionally `seed.sql`)
- Backend: copy `backend/.env.example` -> `backend/.env`, then `npm run dev` in `backend/`
- Frontend: `npm run dev` in `frontend/`

