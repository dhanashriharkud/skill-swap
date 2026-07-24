# SkillSwap Database Diagnostic Script
# Run this to diagnose database connection issues

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  SkillSwap Database Diagnostics" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check 1: MySQL Service Status
Write-Host "[1/5] Checking MySQL Service Status..." -ForegroundColor Yellow
try {
    $service = Get-Service -Name "MySQL80" -ErrorAction SilentlyContinue
    if ($service) {
        if ($service.Status -eq "Running") {
            Write-Host "✓ MySQL80 Service: RUNNING" -ForegroundColor Green
        } else {
            Write-Host "✗ MySQL80 Service: STOPPED" -ForegroundColor Red
            Write-Host "  To start: net start MySQL80 or Start-Service MySQL80" -ForegroundColor Yellow
        }
    } else {
        Write-Host "⚠ MySQL80 Service not found" -ForegroundColor Yellow
        Write-Host "  Check if MySQL is installed or service name is different" -ForegroundColor Yellow
    }
} catch {
    Write-Host "⚠ Could not check service: $_" -ForegroundColor Yellow
}

# Check 2: MySQL Process
Write-Host ""
Write-Host "[2/5] Checking MySQL Process..." -ForegroundColor Yellow
$process = Get-Process -Name "mysqld" -ErrorAction SilentlyContinue
if ($process) {
    Write-Host "✓ MySQL Process: RUNNING (PID: $($process.Id))" -ForegroundColor Green
} else {
    Write-Host "✗ MySQL Process: NOT RUNNING" -ForegroundColor Red
}

# Check 3: Port Listening
Write-Host ""
Write-Host "[3/5] Checking Port 3306..." -ForegroundColor Yellow
$port = Get-NetTCPConnection -LocalPort 3306 -ErrorAction SilentlyContinue
if ($port) {
    Write-Host "✓ Port 3306: LISTENING" -ForegroundColor Green
} else {
    Write-Host "✗ Port 3306: NOT LISTENING" -ForegroundColor Red
    Write-Host "  MySQL may not be running on localhost:3306" -ForegroundColor Yellow
}

# Check 4: Environment Configuration
Write-Host ""
Write-Host "[4/5] Checking .env Configuration..." -ForegroundColor Yellow
$envFile = ".\backend\.env"
if (Test-Path $envFile) {
    Write-Host "✓ .env file found" -ForegroundColor Green
    $content = Get-Content $envFile
    $dbHost = ($content | Select-String "DB_HOST=" | ForEach-Object {$_.Line.Split("=")[1]}).Trim()
    $dbPort = ($content | Select-String "DB_PORT=" | ForEach-Object {$_.Line.Split("=")[1]}).Trim()
    $dbUser = ($content | Select-String "DB_USER=" | ForEach-Object {$_.Line.Split("=")[1]}).Trim()
    $dbName = ($content | Select-String "DB_NAME=" | ForEach-Object {$_.Line.Split("=")[1]}).Trim()
    
    Write-Host "  DB_HOST: $dbHost" -ForegroundColor Cyan
    Write-Host "  DB_PORT: $dbPort" -ForegroundColor Cyan
    Write-Host "  DB_USER: $dbUser" -ForegroundColor Cyan
    Write-Host "  DB_NAME: $dbName" -ForegroundColor Cyan
} else {
    Write-Host "✗ .env file NOT found at $envFile" -ForegroundColor Red
}

# Check 5: Database Connection Test
Write-Host ""
Write-Host "[5/5] Testing Database Connection..." -ForegroundColor Yellow

$testScript = @"
const mysql = require('mysql2/promise');
const path = require('path');
const fs = require('fs');

async function test() {
    try {
        // Load env
        const envPath = path.join(process.cwd(), 'backend', '.env');
        if (fs.existsSync(envPath)) {
            const envContent = fs.readFileSync(envPath, 'utf8');
            envContent.split('\n').forEach(line => {
                const [key, value] = line.split('=');
                if (key && value) {
                    process.env[key.trim()] = value.trim();
                }
            });
        }

        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD,
        });

        console.log('✓ CONNECTION SUCCESSFUL');
        
        const [databases] = await connection.query('SHOW DATABASES');
        const skillswapDb = databases.find(d => d.Database === 'skillswap');
        
        if (skillswapDb) {
            console.log('✓ Database skillswap EXISTS');
            
            await connection.query('USE skillswap');
            const [tables] = await connection.query('SHOW TABLES');
            console.log('✓ Database contains ' + tables.length + ' tables');
            
            if (tables.length === 0) {
                console.log('⚠ WARNING: Database is empty (schema not loaded)');
            }
        } else {
            console.log('✗ Database skillswap NOT FOUND');
            console.log('  Run: mysql -u root -pDhanashri#4789 -e "CREATE DATABASE skillswap;"');
        }

        await connection.end();
        process.exit(0);
    } catch (error) {
        console.error('✗ CONNECTION FAILED:', error.message);
        if (error.code === 'PROTOCOL_CONNECTION_LOST') {
            console.error('  → MySQL server disconnected');
        } else if (error.code === 'ER_ACCESS_DENIED_FOR_USER') {
            console.error('  → Invalid credentials (check DB_PASSWORD in .env)');
        } else if (error.code === 'ECONNREFUSED') {
            console.error('  → Connection refused (MySQL not running)');
        }
        process.exit(1);
    }
}

test();
"@

# Create temp test file
$testFile = ".\backend\test-connection-temp.js"
$testScript | Out-File -FilePath $testFile -Encoding UTF8

# Run test
try {
    $output = & node $testFile 2>&1 | Out-String
    Write-Host $output
} catch {
    Write-Host "Could not run test: $_" -ForegroundColor Yellow
}

# Cleanup
Remove-Item -Path $testFile -ErrorAction SilentlyContinue

# Summary
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Diagnostic Complete" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host ""
Write-Host "If MySQL is NOT running:" -ForegroundColor Cyan
Write-Host "  1. net start MySQL80" -ForegroundColor White
Write-Host "  2. Wait 5 seconds and run this script again" -ForegroundColor White
Write-Host ""
Write-Host "If Database NOT found:" -ForegroundColor Cyan
Write-Host "  1. mysql -u root -pDhanashri#4789" -ForegroundColor White
Write-Host "  2. CREATE DATABASE skillswap;" -ForegroundColor White
Write-Host "  3. EXIT;" -ForegroundColor White
Write-Host "  4. .\setup-database.bat" -ForegroundColor White
Write-Host ""
Write-Host "If all checks pass:" -ForegroundColor Cyan
Write-Host "  1. cd backend" -ForegroundColor White
Write-Host "  2. npm run dev" -ForegroundColor White
Write-Host ""
