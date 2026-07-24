@echo off
REM SkillSwap Database Setup Script for Windows

echo.
echo ========================================
echo  SkillSwap Database Setup
echo ========================================
echo.

REM Check if MySQL is running
echo [1/4] Checking if MySQL is running...
tasklist | findstr /I "mysqld" >nul 2>&1
if %errorlevel% equ 0 (
    echo ✓ MySQL is running
) else (
    echo ✗ MySQL is NOT running
    echo.
    echo Attempting to start MySQL80 service...
    net start MySQL80 >nul 2>&1
    if %errorlevel% equ 0 (
        echo ✓ MySQL80 service started
    ) else (
        echo.
        echo ⚠ Could not auto-start MySQL
        echo.
        echo Please start MySQL manually:
        echo   Option 1: Windows Services (services.msc) - Find "MySQL80" and Start
        echo   Option 2: Command line - Run: net start MySQL80
        echo   Option 3: MySQL Workbench - Click "Local instance MySQL80"
        echo.
        pause
        exit /b 1
    )
)

REM Create database
echo.
echo [2/4] Creating/Verifying database 'skillswap'...
mysql -u root -pDhanashri#4789 -e "CREATE DATABASE IF NOT EXISTS skillswap;" 2>nul
if %errorlevel% equ 0 (
    echo ✓ Database created/verified
) else (
    echo ✗ Failed to create database
    echo.
    echo Troubleshooting:
    echo - Make sure MySQL password is correct: Dhanashri#4789
    echo - If different, edit backend\.env and update DB_PASSWORD
    echo - Try: mysql -u root -p (then enter password manually)
    echo.
    pause
    exit /b 1
)

REM Load schema
echo.
echo [3/4] Loading database schema...
mysql -u root -pDhanashri#4789 skillswap < backend\sql\schema.sql 2>nul
if %errorlevel% equ 0 (
    echo ✓ Schema loaded successfully
) else (
    echo ✗ Failed to load schema
    echo.
    echo Make sure you're in the project root directory
    echo Try running manually: mysql -u root -p skillswap less backend\sql\schema.sql
    echo.
    pause
    exit /b 1
)

REM Install dependencies
echo.
echo [4/4] Installing dependencies...
cd backend
if exist node_modules (
    echo ✓ Dependencies already installed
) else (
    echo Installing npm packages...
    npm install >nul 2>&1
    if %errorlevel% equ 0 (
        echo ✓ Dependencies installed
    ) else (
        echo ✗ Failed to install dependencies
        echo Try: cd backend && npm install
        pause
        exit /b 1
    )
)
cd ..

REM Summary
echo.
echo ========================================
echo  ✓ Setup Complete!
echo ========================================
echo.
echo Your database is now ready!
echo.
echo Next steps:
echo.
echo 1. Start the backend:
echo    cd backend
echo    npm run dev
echo.
echo 2. In another terminal, start the frontend:
echo    cd frontend
echo    npm install
echo    npm run dev
echo.
echo 3. Demo credentials:
echo    Learner: charlie@learner.dev / Learner@123
echo    Mentor: alice@mentor.dev / Mentor@123
echo.
pause
