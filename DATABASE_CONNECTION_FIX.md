# Database Connection Fix Guide

## Current Configuration

Your database is configured in `.env`:
```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=Dhanashri#4789
DB_NAME=skillswap
```

---

## Quick Fix Steps

### Step 1: Check if MySQL is Running

**Windows:**
```powershell
# Open Services or run:
mysql -u root -p
# Password: Dhanashri#4789
```

If MySQL is not running, start it:
```powershell
# Using MySQL Server instance
net start MySQL80

# Or search "MySQL" in Windows Services and start it
```

### Step 2: Check if Database Exists

**Connect to MySQL:**
```bash
mysql -u root -p
# Enter password: Dhanashri#4789
```

**Inside MySQL console:**
```sql
-- Show all databases
SHOW DATABASES;

-- If you see 'skillswap', database exists
-- If not, create it:
CREATE DATABASE skillswap;
```

### Step 3: Create Database Schema

**If the database is empty, run the schema:**
```bash
# Navigate to backend folder
cd c:\Users\omkar\Desktop\platform\backend

# Run schema
mysql -u root -p skillswap < sql/schema.sql
# Password: Dhanashri#4789
```

### Step 4: Seed Demo Data

**Run seed script:**
```bash
npm run seed
```

Or manually in MySQL:
```sql
-- Login to skillswap database
mysql -u root -p skillswap

-- Copy and paste contents of sql/schema.sql
-- Then run: npm run seed
```

### Step 5: Test Connection

**Try starting the backend:**
```bash
cd backend
npm run dev
```

**Expected output if successful:**
```
[backend] MySQL connected
[backend] demo data seeded
[backend] running on http://localhost:4000
```

---

## Complete Troubleshooting

### If you get "Access denied for user 'root'"

**Problem:** Wrong password or user doesn't exist

**Solution 1:** Verify MySQL credentials
```bash
# Test with correct credentials
mysql -h localhost -u root -p
# Enter: Dhanashri#4789
```

**Solution 2:** Update .env if credentials are different
```env
DB_USER=your_mysql_user
DB_PASSWORD=your_mysql_password
```

---

### If you get "Can't connect to MySQL server"

**Problem:** MySQL is not running

**Solution:**

**Windows - Using Services:**
1. Press `Win + R`
2. Type: `services.msc`
3. Find "MySQL80" (or similar)
4. Right-click → Start

**Windows - Using Command Line:**
```powershell
# Start MySQL service
net start MySQL80

# Check if running
tasklist | findstr /I "mysqld"
```

**Windows - Using MySQL Command:**
```bash
# From MySQL bin directory
mysqld --defaults-file="C:\ProgramData\MySQL\MySQL Server 8.0\my.ini"
```

---

### If you get "Unknown database 'skillswap'"

**Problem:** Database doesn't exist

**Solution:**
```bash
# Create database
mysql -u root -p
# Type password

# Inside MySQL:
CREATE DATABASE skillswap;
EXIT;

# Load schema
mysql -u root -p skillswap < sql/schema.sql
```

---

### If you get "Table doesn't exist"

**Problem:** Schema not created

**Solution:**
```bash
cd backend

# Run schema
mysql -u root -p skillswap < sql/schema.sql
# Password: Dhanashri#4789

# Seed demo data
npm run seed
```

---

## Full Setup from Scratch

### Complete installation:
```powershell
# 1. Start MySQL service
net start MySQL80

# 2. Create database
mysql -u root -p < nul
# When prompted for password, type: Dhanashri#4789
# CREATE DATABASE skillswap;
# EXIT;

# Actually, here's the better way:
mysql -u root -pDhanashri#4789 -e "CREATE DATABASE IF NOT EXISTS skillswap;"

# 3. Load schema
mysql -u root -pDhanashri#4789 skillswap < backend\sql\schema.sql

# 4. Install dependencies
cd backend
npm install

# 5. Seed demo data
npm run seed

# 6. Start backend
npm run dev
```

---

## Connection Test Script

**Create file: `backend/test-connection.js`**

```javascript
const mysql = require('mysql2/promise');
const path = require('path');
const { loadEnv } = require('./src/utils/loadEnv');

// Load .env
loadEnv(path.join(__dirname, '.env'));

async function testConnection() {
  console.log('Testing database connection...');
  console.log('Configuration:', {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    database: process.env.DB_NAME,
  });

  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || 'skillswap',
    });

    console.log('✅ Connected successfully!');
    
    const [rows] = await connection.query('SHOW TABLES');
    console.log('📊 Tables in database:', rows.length);
    rows.forEach(r => console.log('   -', Object.values(r)[0]));

    await connection.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    process.exit(1);
  }
}

testConnection();
```

**Run it:**
```bash
node backend/test-connection.js
```

---

## MySQL Service Management

### Check if MySQL is running:
```powershell
# Windows
tasklist | findstr /I mysqld

# Or check service
Get-Service MySQL80 | Select Status
```

### Start MySQL:
```powershell
# Windows
net start MySQL80

# Or
Start-Service MySQL80
```

### Stop MySQL:
```powershell
# Windows
net stop MySQL80

# Or
Stop-Service MySQL80
```

---

## Common Issues & Fixes

| Issue | Cause | Fix |
|-------|-------|-----|
| "Can't connect to MySQL server" | MySQL not running | `net start MySQL80` |
| "Access denied for user 'root'" | Wrong password | Check DB_PASSWORD in .env |
| "Unknown database 'skillswap'" | DB doesn't exist | `CREATE DATABASE skillswap;` |
| "Table 'skillswap.users' doesn't exist" | Schema not loaded | `mysql -u root -p skillswap < sql/schema.sql` |
| Connection timeout | Host/port wrong | Check DB_HOST and DB_PORT in .env |

---

## After Database is Connected

Once MySQL is connected, the backend will:
1. ✅ Connect to the database
2. ✅ Create tables if missing (via schema.sql)
3. ✅ Seed demo data automatically (mentors, mentees, skills)
4. ✅ Start the server on http://localhost:4000

---

## Final Check

**Your configuration looks correct:**
```
✅ DB_HOST: localhost
✅ DB_PORT: 3306  
✅ DB_USER: root
✅ DB_PASSWORD: Dhanashri#4789 (hidden for security)
✅ DB_NAME: skillswap
```

**Just need to:**
1. Make sure MySQL is running
2. Create the database: `CREATE DATABASE skillswap;`
3. Load schema: `mysql -u root -p skillswap < sql/schema.sql`
4. Start backend: `npm run dev`

---

## Need Help?

If connection still fails:
1. Run the test script: `node backend/test-connection.js`
2. Check MySQL logs in: `C:\ProgramData\MySQL\MySQL Server 8.0\Data`
3. Verify MySQL is listening on port 3306: `netstat -an | findstr :3306`
