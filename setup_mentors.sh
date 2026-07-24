#!/bin/bash
# SkillSwap Mentors - Quick Setup

echo "🚀 SkillSwap Mentors - Quick Setup"
echo "==================================="
echo ""

# Step 1: Create Database
echo "📦 Step 1: Creating database..."
mysql -u root -p -e "DROP DATABASE IF EXISTS skillswap;" 2>/dev/null
mysql -u root -p -e "CREATE DATABASE skillswap;"
echo "✅ Database created"
echo ""

# Step 2: Import Schema with Mentors
echo "📋 Step 2: Importing schema and demo mentors..."
mysql -u root -p skillswap < backend/sql/schema.sql
echo "✅ Schema imported with 5 demo mentors"
echo ""

# Step 3: Verify
echo "🔍 Step 3: Verifying mentors in database..."
echo ""
mysql -u root -p skillswap < backend/sql/test_mentors.sql
echo ""

echo "✅ Setup Complete!"
echo ""
echo "Next steps:"
echo "==========="
echo "1. Terminal 1 - Start Backend:"
echo "   cd backend && npm start"
echo ""
echo "2. Terminal 2 - Start Frontend:"
echo "   cd frontend && npm run dev"
echo ""
echo "3. Open Browser:"
echo "   http://localhost:5173"
echo ""
echo "4. Login as Learner:"
echo "   Email: charlie@learner.dev"
echo "   Password: Learner@123"
echo ""
echo "5. Search Mentors:"
echo "   Try searching for: React, MySQL, Python"
echo ""
echo "==================================="
