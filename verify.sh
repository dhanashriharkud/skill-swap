#!/bin/bash
# SkillSwap Platform - Verification Checklist
# Run this to verify your setup is working

echo "🔍 SkillSwap Platform - Verification Checklist"
echo "=============================================="
echo ""

ERRORS=0

# 1. Check Node.js
echo "1️⃣  Checking Node.js..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v)
    echo "   ✅ Node.js: $NODE_VERSION"
else
    echo "   ❌ Node.js not found. Install from https://nodejs.org"
    ERRORS=$((ERRORS+1))
fi

# 2. Check npm
echo ""
echo "2️⃣  Checking npm..."
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm -v)
    echo "   ✅ npm: $NPM_VERSION"
else
    echo "   ❌ npm not found"
    ERRORS=$((ERRORS+1))
fi

# 3. Check MySQL
echo ""
echo "3️⃣  Checking MySQL..."
if command -v mysql &> /dev/null; then
    MYSQL_VERSION=$(mysql --version)
    echo "   ✅ MySQL: $MYSQL_VERSION"
else
    echo "   ⚠️  MySQL not in PATH. Make sure it's installed & running"
fi

# 4. Check backend files
echo ""
echo "4️⃣  Checking backend files..."
if [ -f "backend/package.json" ]; then
    echo "   ✅ backend/package.json found"
else
    echo "   ❌ backend/package.json not found"
    ERRORS=$((ERRORS+1))
fi

if [ -f "backend/.env" ]; then
    echo "   ✅ backend/.env found"
else
    echo "   ❌ backend/.env not found (but will use defaults)"
fi

if [ -f "backend/sql/schema.sql" ]; then
    echo "   ✅ backend/sql/schema.sql found"
else
    echo "   ❌ backend/sql/schema.sql not found"
    ERRORS=$((ERRORS+1))
fi

# 5. Check frontend files
echo ""
echo "5️⃣  Checking frontend files..."
if [ -f "frontend/package.json" ]; then
    echo "   ✅ frontend/package.json found"
else
    echo "   ❌ frontend/package.json not found"
    ERRORS=$((ERRORS+1))
fi

# 6. Check if dependencies are installed
echo ""
echo "6️⃣  Checking if dependencies are installed..."
if [ -d "backend/node_modules" ]; then
    echo "   ✅ backend/node_modules exists"
else
    echo "   ⚠️  backend/node_modules not found"
    echo "      Run: cd backend && npm install"
fi

if [ -d "frontend/node_modules" ]; then
    echo "   ✅ frontend/node_modules exists"
else
    echo "   ⚠️  frontend/node_modules not found"
    echo "      Run: cd frontend && npm install"
fi

# 7. Summary
echo ""
echo "=============================================="
if [ $ERRORS -eq 0 ]; then
    echo "✅ All checks passed!"
    echo ""
    echo "Next steps:"
    echo "1. Start backend: cd backend && npm start"
    echo "2. Start frontend: cd frontend && npm run dev"
    echo "3. Open browser: http://localhost:5173"
else
    echo "❌ $ERRORS issue(s) found. See above for details."
fi
echo "=============================================="
