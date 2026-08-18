@echo off
echo ============================================
echo  FPAS Database Setup
echo ============================================
echo.

echo [1] Starting MySQL service...
"C:\xampp\mysql\bin\mysql.exe" -u root -e "SELECT 1;" >nul 2>&1
if %errorlevel% neq 0 (
    echo MySQL is not running!
    echo.
    echo Please do the following:
    echo 1. Open XAMPP Control Panel
    echo 2. Click "Start" next to MySQL
    echo 3. Wait until MySQL shows "Running"
    echo 4. Run this script again
    echo.
    pause
    exit /b 1
)
echo MySQL is running!

echo.
echo [2] Creating database and importing schema...
"C:\xampp\mysql\bin\mysql.exe" -u root < "database\schema.sql"
if %errorlevel% neq 0 (
    echo ERROR: Failed to import database!
    pause
    exit /b 1
)
echo Database imported successfully!

echo.
echo [3] Verifying tables...
"C:\xampp\mysql\bin\mysql.exe" -u root fpas_db -e "SHOW TABLES;"
echo.
echo [4] Verifying sample users...
"C:\xampp\mysql\bin\mysql.exe" -u root fpas_db -e "SELECT employee_id, full_name, role FROM staff;"

echo.
echo ============================================
echo  Database Setup Complete!
echo ============================================
echo.
echo Access the app at:
echo http://localhost/faculty%%20project/
echo.
pause
