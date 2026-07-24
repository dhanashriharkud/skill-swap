#!/bin/bash
# Quick setup script for SkillSwap platform
# Run: bash setup.sh (on Linux/Mac) or setup.bat (on Windows)

echo "🚀 SkillSwap Platform Setup"
echo "================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Please install Node.js v18+ from https://nodejs.org"
    exit 1
fi

echo "✅ Node.js found: $(node -v)"
echo ""

# Check if MySQL is installed/accessible
if ! command -v mysql &> /dev/null; then
    echo "⚠️  MySQL not found in PATH"
    echo "Make sure MySQL is installed and running"
else
    echo "✅ MySQL found"
fi

echo ""
echo "📦 Installing backend dependencies..."
cd backend
npm install

echo ""
echo "📦 Installing frontend dependencies..."
cd ../frontend
npm install

echo ""
echo "✅ Dependencies installed!"
echo ""
echo "================================"
echo "🎯 Next Steps:"
echo "================================"
echo ""
echo "1. Verify MySQL is running:"
echo "   - On Windows: Open MySQL command prompt or check Services"
echo "   - On Linux/Mac: brew services start mysql"
echo ""
echo "2. Create database (open MySQL client):"
echo "   CREATE DATABASE IF NOT EXISTS skillswap;"
echo ""
echo "3. Import schema:"
echo "   mysql -u root -p skillswap < backend/sql/schema.sql"
echo ""
echo "4. Update backend/.env with your MySQL credentials"
echo ""
echo "5. Start backend (Terminal 1, from project root):"
echo "   cd backend && npm start"
echo ""
echo "6. Start frontend (Terminal 2, from project root):"
echo "   cd frontend && npm run dev"
echo ""
echo "7. Open browser: http://localhost:5173"
echo ""
echo "Demo Login:"
echo "  Email: alice@mentor.dev"
echo "  Password: Mentor@123"
echo ""
echo "================================"
