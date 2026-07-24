# 🎯 Mentors Setup & Testing Guide

## ✅ What I Added

I've added **5 demo mentors** with skills and availability slots to your database schema:

### Demo Mentors:
1. **Alice Johnson** - React, Node.js, JavaScript
2. **Bob Smith** - MySQL, REST API, JavaScript
3. **Sarah Williams** - React, TypeScript, HTML/CSS
4. **Mike Davis** - Python, REST API, Node.js
5. **Emma Wilson** - MySQL, REST API, JavaScript

### Demo Learner:
- **Charlie Brown** - Wants to learn: React, Node.js, MySQL

All demo users have password: `Mentor@123` or `Learner@123`

---

## 🚀 Setup Steps

### Step 1: Delete Old Database (If Needed)
If you already have a skillswap database with the old schema:

```bash
mysql -u root -p -e "DROP DATABASE IF EXISTS skillswap;"
```

### Step 2: Create Fresh Database & Import Schema
```bash
# Create database
mysql -u root -p -e "CREATE DATABASE skillswap;"

# Import updated schema with demo data
mysql -u root -p skillswap < backend/sql/schema.sql
```

This automatically creates:
- ✅ All 8 tables
- ✅ 5 mentors with offered skills
- ✅ 1 learner
- ✅ Demo skills (React, Node.js, MySQL, etc.)
- ✅ Available time slots for each mentor

### Step 3: Start Backend
```bash
cd backend
npm start
```

You should see:
```
[backend] MySQL connected
```

### Step 4: Start Frontend
```bash
cd frontend
npm run dev
```

Opens: **http://localhost:5173**

---

## 🧪 Testing Mentors (2 Ways)

### Method 1: Test in MySQL (Quick Verification)

```bash
# Check if mentors exist
mysql -u root -p skillswap < backend/sql/test_mentors.sql
```

Output should show:
```
5 total mentors with offered skills
6 available time slots
8 skills in database
```

### Method 2: Test in Frontend (Full Testing)

1. **Open Browser:** http://localhost:5173
2. **Login as Learner:**
   - Email: `charlie@learner.dev`
   - Password: `Learner@123`
3. **Go to Marketplace:**
   - Click "🏪 Marketplace" tab
4. **Search for Mentors:**
   - Search: `React`
   - Click "🔍 Search mentors"
   - **Should see Alice & Sarah** with:
     - ✅ Names and ratings
     - ✅ Available slots count
     - ✅ Offered skills displayed

5. **Try Different Searches:**
   - Search: `MySQL` → Should see Bob & Emma
   - Search: `Python` → Should see Mike
   - Search: `JavaScript` → Should see all mentors

---

## 📋 Frontend Testing Checklist

- [ ] Search returns mentors (try "React", "MySQL", "Python")
- [ ] Can see mentor names, ratings, available slots
- [ ] Can click on a mentor card
- [ ] Can see offered skills listed
- [ ] Mentor search is fast and responsive

---

## 🔍 Mentor Login Testing

You can also test as a **Mentor** to create more time slots:

### Test as Alice Mentor:
1. Logout (if logged in)
2. Login with:
   - Email: `alice@mentor.dev`
   - Password: `Mentor@123`
3. Go to **Profile** tab:
   - ✅ See your offered skills (React, Node.js, JavaScript)
   - ✅ Create new availability time slots
   - ✅ See existing slots

### Create New Time Slot:
1. Go to Profile → Availability section
2. Set start time (e.g., Tomorrow 10:00 AM)
3. Set end time (e.g., Tomorrow 11:00 AM)
4. Click "📅 Create time slot"
5. ✅ New slot appears in availability list

---

## 🛠️ If Mentors Don't Appear

### Problem: No mentors showing in search

**Solution 1: Re-import Schema**
```bash
# Drop old database
mysql -u root -p -e "DROP DATABASE IF EXISTS skillswap;"

# Create fresh database
mysql -u root -p -e "CREATE DATABASE skillswap;"

# Import schema with embedded mentor data
mysql -u root -p skillswap < backend/sql/schema.sql

# Verify
mysql -u root -p skillswap < backend/sql/test_mentors.sql
```

**Solution 2: Check Database**
```bash
# Login to MySQL
mysql -u root -p skillswap

# Check mentors
SELECT COUNT(*) FROM users;  -- Should show 6 (5 mentors + 1 learner)
SELECT * FROM user_skills;  -- Should show mentor skill assignments
SELECT * FROM skills;        -- Should show 8 skills
EXIT;
```

**Solution 3: Clear Browser Cache**
```
F12 → Application → Storage → Clear Site Data → Refresh Page
```

**Solution 4: Restart Backend**
```bash
# In backend terminal: Ctrl+C
# Then:
npm start
```

---

## 📊 Database Structure (How It Works)

```
Mentors are stored in the users table with:
├─ id: unique identifier
├─ name: mentor name
├─ email: login email
├─ password_hash: bcrypt hashed password
├─ credits: current balance
└─ created_at: registration time

Their skills are in user_skills table:
├─ user_id: links to users
├─ skill_id: links to skills
├─ type: 'offer' (mentor teaches) or 'learn' (mentor wants to learn)

Available times are in time_slots table:
├─ mentor_id: links to users
├─ start_time: when slot starts
├─ end_time: when slot ends
├─ is_booked: 0=available, 1=booked
```

---

## 🎓 Test Scenarios

### Scenario 1: Basic Mentor Search
1. Login as Charlie (learner)
2. Go to Marketplace
3. Search for "React"
4. Should see Alice & Sarah mentor cards

### Scenario 2: Book a Session
1. Logged in as Charlie
2. Click on Alice mentor card
3. Select "React" from dropdown
4. Click "📅 Load available time slots"
5. Select a time slot
6. Click "✅ Confirm booking"
7. ✅ Should see "Booking confirmed!" message

### Scenario 3: Real-time Chat
1. Booking confirmed
2. Auto-navigate to Sessions tab
3. Click on the session you just booked
4. Chat opens
5. Type a message
6. ✅ Message should appear instantly

### Scenario 4: Complete & Review
1. Logout & login as Alice (mentor)
2. Go to Sessions tab
3. Click "✅ Mark completed"
4. Credits earned (mentor gets 5 credits)
5. Logout & login as Charlie
6. Go to Sessions tab
7. Fill in rating & comment
8. Click "⭐ Submit review"
9. ✅ Review saved, mentor rating updated

---

## 📝 Demo User Credentials

**Copy-paste ready:**

```
=== MENTORS ===
alice@mentor.dev / Mentor@123
bob@mentor.dev / Mentor@123
sarah@mentor.dev / Mentor@123
mike@mentor.dev / Mentor@123
emma@mentor.dev / Mentor@123

=== LEARNER ===
charlie@learner.dev / Learner@123
```

All start with 30 credits.

---

## 🎯 Quick Verification Commands

```bash
# 1. Check database is created
mysql -u root -p -e "SHOW DATABASES LIKE 'skillswap';"

# 2. Check tables exist
mysql -u root -p skillswap -e "SHOW TABLES;"

# 3. Check mentors
mysql -u root -p skillswap -e "SELECT COUNT(*) as total_mentors FROM user_skills WHERE type='offer';"

# 4. Check time slots
mysql -u root -p skillswap -e "SELECT COUNT(*) as available_slots FROM time_slots WHERE is_booked=0;"

# 5. Run full test
mysql -u root -p skillswap < backend/sql/test_mentors.sql
```

---

## ✨ API Endpoint (For Testing)

You can also test the API directly:

```bash
# Search mentors by skill name
curl "http://localhost:4000/api/mentors?query=React"

# Search with filters
curl "http://localhost:4000/api/mentors?query=React&available=true&minRating=0"

# Should return:
# {
#   "mentors": [
#     { "id": 1, "name": "Alice Johnson", "avg_rating": null, "available_slots": 2, "offered_skills": "React, Node.js, JavaScript" },
#     { "id": 3, "name": "Sarah Williams", "avg_rating": null, "available_slots": 1, "offered_skills": "React, TypeScript, HTML/CSS" }
#   ]
# }
```

---

## 📞 Everything Working?

If mentors are showing in:
- ✅ MySQL query results
- ✅ Frontend search results
- ✅ Can book sessions
- ✅ Can chat with mentors

**Then you're all set! 🎉**

If issues persist, check:
1. Backend logs for errors (`npm start` output)
2. Browser console (`F12`)
3. Database connection in `.env`
4. MySQL is running

---

**Happy mentoring! 🚀**
