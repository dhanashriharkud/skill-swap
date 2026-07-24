# SkillSwap Platform - Complete Setup Guide

## 🚀 Quick Start (5 Minutes)

### Prerequisites
- **Node.js** (v18+)
- **MySQL Server** (v5.7+ or MySQL 8.0+)
- **npm** or **yarn**

---

## 📋 Step 1: Database Setup

### 1.1 Create Database
Open MySQL client and run:

```sql
CREATE DATABASE IF NOT EXISTS skillswap;
USE skillswap;
```

### 1.2 Import Schema
Run the SQL schema file to create all tables:

```bash
# From MySQL command line:
mysql -u root -p skillswap < backend/sql/schema.sql

# OR via MySQL Workbench: File → Open SQL Script → backend/sql/schema.sql
```

**Tables Created:**
- `users` - User accounts with credits
- `skills` - Available skills (React, Node.js, MySQL, etc.)
- `user_skills` - Many-to-many: which user offers/learns which skill
- `time_slots` - Mentor availability (mentor creates slots)
- `sessions` - Bookings (learner books a slot from mentor)
- `reviews` - Session ratings & feedback
- `chat_messages` - Real-time chat history
- `transactions` - Credit earning/spending history

---

## 🔧 Step 2: Backend Setup

### 2.1 Navigate to Backend
```bash
cd backend
```

### 2.2 Install Dependencies
```bash
npm install
```

### 2.3 Verify .env Configuration
Check/update `backend/.env`:

```env
# Database (verify these match your MySQL setup)
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=Dhanashri#4789
DB_NAME=skillswap

# Server
PORT=4000
FRONTEND_ORIGIN=http://localhost:5173

# JWT
JWT_SECRET=dev_change_me_to_a_long_random_string_please
COOKIE_NAME=token
COOKIE_SECURE=false
COOKIE_SAMESITE=lax
JWT_COOKIE_MAX_AGE_MS=604800000

# Credits
DEFAULT_CREDITS=10
CREDIT_COST=5
CREDIT_EARNED=5
```

### 2.4 Test Database Connection
```bash
npm start
```

Watch for: `[backend] MySQL connected`

If you see this ✅, the database connection is working!

### 2.5 Seed Demo Data
Demo data will auto-seed on first startup if no mentors exist. Or manually run:

```bash
npm run seed
```

This creates:
- **Alice Mentor** - Teaches React, Node.js, JavaScript
- **Bob Mentor** - Teaches MySQL, JavaScript  
- **Charlie Learner** - Wants to learn React, MySQL
- **Time slots** - Available booking times
- **Demo session** - Already booked with chat messages

---

## 🎨 Step 3: Frontend Setup

### 3.1 Navigate to Frontend (New Terminal)
```bash
cd frontend
```

### 3.2 Install Dependencies
```bash
npm install
```

### 3.3 Start Dev Server
```bash
npm run dev
```

Output will show:
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
```

---

## ✅ Step 4: Test the Application

### Access the App
Open browser: **http://localhost:5173**

### Test Flow

#### 4.1 Login as Mentor
1. Click "🔑 Login"
2. Use: `alice@mentor.dev` / `Mentor@123`
3. You should see:
   - ✅ **"Welcome back!"** toast notification
   - ✅ **Marketplace** tab with mentor search
   - ✅ **Profile** tab showing "React, Node.js, JavaScript" offers
   - ✅ **Sessions** tab with available time slots

#### 4.2 View Mentor Profile
1. Click **Profile** tab
2. See your offered skills and learner skills
3. See your availability slots

#### 4.3 Logout & Login as Learner
1. Click **🚪 Logout** (top-right)
2. Click **🔑 Login**
3. Use: `charlie@learner.dev` / `Learner@123`

#### 4.4 Search for Mentors
1. Click **🏪 Marketplace**
2. Type "React" in skill search
3. Click **🔍 Search mentors**
4. Should see **Alice Mentor** card with:
   - ⭐ Rating (or "New" if no reviews)
   - 📅 Available slots count
   - Skills listed

#### 4.5 Book a Mentor
1. Click on **Alice Mentor** card
2. **Select Skill**: Choose "React" from dropdown
3. Click **📅 Load available time slots**
4. Select a time slot (e.g., "Tomorrow 10:00 AM")
5. Review booking cost: **10 credits**
6. Click **✅ Confirm booking**
7. ✅ Confirm message: **"Booking confirmed! 🎉"**

#### 4.6 Open Real-time Chat
1. Click **📋 Sessions** tab
2. Click on your booked session
3. See existing messages from demo data
4. Type message in chat box
5. Click **📤 Send**
6. ✅ Message appears instantly (Socket.io real-time)

#### 4.7 Mark Session Complete (as Mentor)
1. Logout & login as Alice: `alice@mentor.dev` / `Mentor@123`
2. Go to **Sessions** tab
3. Find session with Charlie
4. Click **✅ Mark completed**
5. Status changes from "scheduled" to "completed"
6. Mentor earns **5 credits**

#### 4.8 Leave Review (as Learner)
1. Logout & login as Charlie: `charlie@learner.dev` / `Learner@123`
2. Go to **Sessions** tab
3. See completed session with review form
4. Rate (1-5 stars) and add comment
5. Click **⭐ Submit review**
6. ✅ Review saved & mentor rating updates

---

## 🐛 Troubleshooting

### Issue: "Not authenticated" errors
**Solution:** Clear browser cookies and login again
```
F12 → Application → Cookies → Delete token cookie → Refresh
```

### Issue: Mentor search returns no results
**Solution:** Ensure demo data seeded
```bash
npm run seed
```

### Issue: Database connection error
**Solution:** Verify MySQL is running and .env credentials are correct
```bash
# Test MySQL connection:
mysql -h localhost -u root -p skillswap -e "SELECT 1;"
```

### Issue: Port 4000 already in use
**Solution:** Use a different port
```bash
# In backend/.env:
PORT=4001
```

### Issue: Socket.io chat not updating
**Solution:** Check browser console (F12) for errors, refresh page

---

## 📊 API Endpoints Reference

### Authentication
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Login (sets HTTP-only cookie)
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout (clears cookie)

### Skills
- `GET /api/skills/me` - Get my offer/learn skills
- `PUT /api/skills/me` - Update offer/learn skills
- `GET /api/skills/search` - Search available skills

### Mentors
- `GET /api/mentors` - Search mentors (with filters)

### Time Slots
- `POST /api/timeslots` - Create availability slot (mentor)
- `GET /api/timeslots/mentor/:id` - Get mentor's slots

### Bookings & Sessions
- `POST /api/bookings` - Book a session (learner)
- `GET /api/sessions/me` - Get my sessions
- `POST /api/sessions/:id/complete` - Mark complete (mentor)

### Chat & Reviews
- `GET /api/chat/:sessionId/messages` - Get chat history
- `POST /api/reviews` - Submit review (learner)

---

## 💡 Key Features Explained

### 1. **HTTP-only JWT Cookies** 🔒
- Token stored in HTTP-only cookie (secure, not accessible to JavaScript)
- Sent automatically with `credentials: 'include'` in API calls
- Prevents XSS attacks

### 2. **Transaction Locking** 🔐
- Double-booking prevented via MySQL transaction locking (`FOR UPDATE`)
- Session credits deduction is atomic

### 3. **Real-time Chat** 💬
- Socket.io manages connections and rooms
- Messages saved to database
- Joins `session:sessionId` room on connect

### 4. **Credit System** 💎
- Learner: -10 credits per booking, gets refund mechanism
- Mentor: +5 credits per completed session
- Transactions table tracks all movements

### 5. **Mentor Discovery** 🔍
- Search by skill name, category, min rating
- Shows available slots count
- Filters mentors by availability

---

## 🚀 Production Deployment Checklist

Before deploying to production:

- [ ] Change `JWT_SECRET` to a strong random string
- [ ] Set `COOKIE_SECURE=true` (requires HTTPS)
- [ ] Update `DB_PASSWORD` (don't hardcode)
- [ ] Update `DB_HOST` to your RDS/managed database
- [ ] Set `NODE_ENV=production`
- [ ] Enable HTTPS/SSL
- [ ] Update `FRONTEND_ORIGIN` to your domain
- [ ] Set up database backups
- [ ] Add rate limiting to API
- [ ] Monitor Socket.io connections

---

## 📝 Database Schema

```
users ←→ user_skills ←→ skills
  ↓
time_slots (mentor's availability)
  ↓
sessions (booking made)
  ↓
├─ chat_messages (real-time chat)
├─ reviews (learner's rating)
└─ transactions (credit movement)
```

---

## 🎯 Demo Users

| Email | Password | Role | Credits |
|-------|----------|------|---------|
| alice@mentor.dev | Mentor@123 | Mentor (React, Node.js, JS) | 30 |
| bob@mentor.dev | Mentor@123 | Mentor (MySQL, JS) | 30 |
| charlie@learner.dev | Learner@123 | Learner | 30 |

---

## ❓ FAQ

**Q: How do I add a new skill to the database?**
A: Use the Profile page → "Add offer" or "Add learn" → Save. New skills are auto-inserted.

**Q: Can I modify credit costs?**
A: Yes, update in `backend/.env`:
```
CREDIT_COST=10       # Cost per booking
CREDIT_EARNED=5      # Cost to earn per session
```

**Q: How do sessions time out?**
A: Currently no timeout. In production, add a scheduled job to auto-mark expired sessions.

**Q: Is the chat encrypted?**
A: Messages are sent over HTTPS/WSS in production. For end-to-end encryption, add TweetNaCl.js

---

## 📞 Support

For issues:
1. Check console logs (`npm start` output)
2. Check browser console (`F12`)
3. Verify MySQL is running: `mysql -u root -p -e "SELECT 1;"`
4. Verify `.env` configuration

---

**Happy learning! 🎉**
