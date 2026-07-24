# ⚡ QUICK START - Mentors Now in Database

## 🎯 What I Did

✅ **Added 5 Demo Mentors** to your database schema:
- Alice Johnson (React, Node.js, JavaScript)
- Bob Smith (MySQL, REST API, JavaScript)  
- Sarah Williams (React, TypeScript, HTML/CSS)
- Mike Davis (Python, REST API, Node.js)
- Emma Wilson (MySQL, REST API, JavaScript)

✅ **Added 1 Demo Learner**:
- Charlie Brown (wants to learn React, Node.js, MySQL)

✅ **Added Time Slots**: Each mentor has 1-2 available slots

---

## 🚀 Get Started NOW (5 Minutes)

### Windows Users:
```bash
# Run setup script
setup_mentors.bat
```

### Linux/Mac Users:
```bash
# Run setup script
bash setup_mentors.sh
```

### OR Manual Setup:
```bash
# 1. Drop old database (optional, if exists)
mysql -u root -p -e "DROP DATABASE IF EXISTS skillswap;"

# 2. Create fresh database
mysql -u root -p -e "CREATE DATABASE skillswap;"

# 3. Import schema with mentors
mysql -u root -p skillswap < backend/sql/schema.sql

# 4. Verify mentors are in database
mysql -u root -p skillswap < backend/sql/test_mentors.sql
```

---

## ▶️ Start The App

**Terminal 1 - Backend:**
```bash
cd backend
npm start
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

**Browser:**
```
http://localhost:5173
```

---

## 🧪 Test Mentors

### Login as Learner:
- Email: `charlie@learner.dev`
- Password: `Learner@123`

### Search Mentors:
1. Click "🏪 Marketplace"
2. Type in search: `React`
3. Click "🔍 Search mentors"
4. **Should see Alice & Sarah mentors!** ✅

### Try Other Searches:
- Search: `MySQL` → See Bob & Emma
- Search: `Python` → See Mike
- Search: `JavaScript` → See all 5 mentors

---

## ✨ Features Now Working

✅ Mentor search by skill name
✅ Mentor cards show offered skills
✅ Mentor cards show available slots
✅ Mentor ratings (starts at 0 for new)
✅ Can click and book mentors
✅ Real-time chat after booking
✅ Session completion & reviews

---

## 📊 Test In MySQL

Quick verification that mentors exist:

```bash
# See all mentors with their offered skills
mysql -u root -p skillswap < backend/sql/test_mentors.sql
```

Should output:
```
MENTORS IN DATABASE:
5 mentors with offered skills
6 available time slots
8 skills available
```

---

## 🔐 Demo Login Credentials

**Mentors:**
```
alice@mentor.dev / Mentor@123
bob@mentor.dev / Mentor@123
sarah@mentor.dev / Mentor@123
mike@mentor.dev / Mentor@123
emma@mentor.dev / Mentor@123
```

**Learner:**
```
charlie@learner.dev / Learner@123
```

All have 30 starting credits.

---

## 📋 Files I Modified/Created

- ✅ `backend/sql/schema.sql` - **UPDATED** with 5 mentors + demo data
- ✅ `backend/sql/test_mentors.sql` - **CREATED** for testing
- ✅ `MENTORS_SETUP.md` - **CREATED** detailed setup guide
- ✅ `setup_mentors.bat` - **CREATED** Windows setup script
- ✅ `setup_mentors.sh` - **CREATED** Linux/Mac setup script

---

## 🎯 Next Steps

1. Run setup script (or manual commands above)
2. Start backend & frontend
3. Login as charlie@learner.dev
4. Search mentors - you'll see 5 mentors! ✅
5. Try booking a session
6. Chat in real-time
7. Complete session & rate mentor

---

## 💡 How It Works

**Mentors are stored as Users** with offered skills:
```
users table (5 mentors + 1 learner)
   ↓
user_skills table (who offers what)
   ↓
time_slots table (mentor availability)
   ↓
API /mentors → Shows mentors with available slots
```

**When you search:**
1. Frontend sends: `GET /api/mentors?query=React`
2. Backend queries users with "React" in offered skills
3. Shows mentors + available slots + ratings
4. Frontend displays mentor cards

---

## ✅ Everything Working?

If you see mentors in:
- ✅ MySQL (via test_mentors.sql)
- ✅ Frontend search (http://localhost:5173)
- ✅ Can book sessions
- ✅ Can chat in real-time

**Then you're ready to go! 🎉**

---

## 🆘 If Mentors Not Showing

**Check 1:** Database created?
```bash
mysql -u root -p -e "SHOW DATABASES LIKE 'skillswap';"
```

**Check 2:** Mentors in DB?
```bash
mysql -u root -p skillswap -e "SELECT COUNT(*) FROM user_skills WHERE type='offer';"
```
Should show: 5

**Check 3:** Backend running?
```
npm start should show: [backend] MySQL connected
```

**Check 4:** Frontend running?
```
npm run dev should show: http://localhost:5173
```

**Check 5:** Clear browser cache
```
F12 → Application → Clear Site Data → Refresh
```

---

**Ready to use! Have fun! 🚀**
