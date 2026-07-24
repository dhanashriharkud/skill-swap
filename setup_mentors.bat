@echo off
REM SkillSwap Mentors - Quick Setup for Windows

echo.
echo 🚀 SkillSwap Mentors - Quick Setup (Windows)
echo ===========================================
echo.

REM Step 1: Create Database
echo 📦 Step 1: Dropping old database and creating new one...
mysql -u root -p -e "DROP DATABASE IF EXISTS skillswap;" >nul 2>&1
mysql -u root -p -e "CREATE DATABASE skillswap;"
if %errorlevel% neq 0 (
    echo ❌ Failed to create database
    echo Make sure MySQL is running and password is correct
    pause
    exit /b 1
)
echo ✅ Database created
echo.

REM Step 2: Import Schema with Mentors
echo 📋 Step 2: Importing schema with demo mentors...
mysql -u root -p skillswap < backend\sql\schema.sql
if %errorlevel% neq 0 (
    echo ❌ Failed to import schema
    pause
    exit /b 1
)
echo ✅ Schema imported with 5 demo mentors
echo.

REM Step 3: Verify
echo 🔍 Step 3: Verifying mentors in database...
echo.
mysql -u root -p skillswap < backend\sql\test_mentors.sql
echo.

echo ✅ Setup Complete!
echo.
echo Next steps:
echo ===========
echo 1. Open Terminal 1 - Start Backend:
echo    cd backend
echo    npm start
echo.
echo 2. Open Terminal 2 - Start Frontend:
echo    cd frontend
echo    npm run dev
echo.
echo 3. Open Browser:
echo    http://localhost:5173
echo.
echo 4. Login as Learner:
echo    Email: charlie@learner.dev
echo    Password: Learner@123
echo.
echo 5. Search Mentors:
echo    Try: React, MySQL, Python
echo.
echo ===========
echo.
pause
