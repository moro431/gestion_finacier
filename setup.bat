@echo off
REM ================================================================
REM   GESFIN - Complete Setup & Launch Script (Windows)
REM ================================================================

echo.
echo ============================================================
echo   ^<27^>^<91m  GESFIN - Complete Setup ^& Launch^<27^>^<0m
echo ============================================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [WARNING] Node.js is not installed. Attempting to install with Chocolatey...
    where choco >nul 2>nul
    if %errorlevel% neq 0 (
        echo [ERROR] Chocolatey is not available. Please install Node.js manually from https://nodejs.org/
        pause
        exit /b 1
    )
    choco install nodejs-lts -y
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install Node.js with Chocolatey.
        pause
        exit /b 1
    )
)

for /f "tokens=2 delims=v" %%i in ('node -v') do set NODE_VERSION=%%i
set REQUIRED_NODE_VERSION=14.0.0
for /f "tokens=1-2 delims=." %%a in ("%NODE_VERSION%") do set /a NODE_MAJOR=%%a & set /a NODE_MINOR=%%b
for /f "tokens=1-2 delims=." %%a in ("%REQUIRED_NODE_VERSION%") do set /a REQ_MAJOR=%%a & set /a REQ_MINOR=%%b
if %NODE_MAJOR% lss %REQ_MAJOR% (
    echo [WARNING] Node.js version is %NODE_VERSION% (requires >= %REQUIRED_NODE_VERSION%).
    choco upgrade nodejs-lts -y
)
if %NODE_MAJOR% equ %REQ_MAJOR% if %NODE_MINOR% lss %REQ_MINOR% (
    echo [WARNING] Node.js version is %NODE_VERSION% (requires >= %REQUIRED_NODE_VERSION%).
    choco upgrade nodejs-lts -y
)

for /f "tokens=2 delims=v" %%i in ('node -v') do set NODE_VERSION=%%i
 echo [INFO] Node.js version %NODE_VERSION% OK

REM Check if PostgreSQL is installed
where psql >nul 2>nul
if %errorlevel% neq 0 (
    echo [WARNING] PostgreSQL is not installed. Attempting to install with Chocolatey...
    where choco >nul 2>nul
    if %errorlevel% neq 0 (
        echo [ERROR] Chocolatey is not available. Please install PostgreSQL manually from https://www.postgresql.org/download/
        pause
        exit /b 1
    )
    choco install postgresql -y
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install PostgreSQL with Chocolatey.
        pause
        exit /b 1
    )
)

for /f "tokens=3" %%i in ('psql --version') do set PSQL_VERSION=%%i
set REQUIRED_PSQL_VERSION=12.0
for /f "tokens=1-2 delims=." %%a in ("%PSQL_VERSION%") do set /a PSQL_MAJOR=%%a & set /a PSQL_MINOR=%%b
for /f "tokens=1-2 delims=." %%a in ("%REQUIRED_PSQL_VERSION%") do set /a REQ_PSQL_MAJOR=%%a & set /a REQ_PSQL_MINOR=%%b
if %PSQL_MAJOR% lss %REQ_PSQL_MAJOR% (
    echo [WARNING] PostgreSQL version is %PSQL_VERSION% (requires >= %REQUIRED_PSQL_VERSION%).
    choco upgrade postgresql -y
)
if %PSQL_MAJOR% equ %REQ_PSQL_MAJOR% if %PSQL_MINOR% lss %REQ_PSQL_MINOR% (
    echo [WARNING] PostgreSQL version is %PSQL_VERSION% (requires >= %REQUIRED_PSQL_VERSION%).
    choco upgrade postgresql -y
)

for /f "tokens=3" %%i in ('psql --version') do set PSQL_VERSION=%%i
 echo [INFO] PostgreSQL version %PSQL_VERSION% OK

echo [1/5] Installing backend dependencies...
if exist node_modules (
    echo [SKIP] Backend dependencies already installed
) else (
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install backend dependencies
        pause
        exit /b 1
    )
    echo [✓] Backend dependencies installed
)
echo.

echo [2/5] Installing frontend dependencies...
if exist client\node_modules (
    echo [SKIP] Frontend dependencies already installed
) else (
    cd client
    call npm install
    cd ..
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install frontend dependencies
        pause
        exit /b 1
    )
    echo [✓] Frontend dependencies installed
)
echo.

echo [3/5] Checking environment configuration...
if not exist .env (
    echo [WARNING] .env file not found. Creating from defaults...
    (
        echo NODE_ENV=development
        echo PORT=5000
        echo DB_HOST=localhost
        echo DB_PORT=5432
        echo DB_USER=postgres
        echo DB_PASSWORD=49568254
        echo DB_NAME=mern_dashboard
        echo JWT_SECRET=your_jwt_secret_key_here_min_32_chars_long
        echo JWT_SECRET_KEY=your_jwt_secret_key_for_clients_here
        echo ENCRYPTION_SECRET=your_encryption_secret_hex_here
        echo SMPT_HOST=smtp.gmail.com
        echo SMPT_PORT=587
        echo SMPT_SERVICE=gmail
        echo SMPT_MAIL=your_email@gmail.com
        echo SMPT_PASSWORD=your_app_password_here
        echo RAZORPAY_KEY_ID=your_razorpay_key_id
        echo RAZORPAY_SECRET_KEY=your_razorpay_secret_key
        echo OS_USERNAME=your_openstack_username
        echo OS_PASSWORD=your_openstack_password
        echo DASHBOARD_URL=http://localhost:5173
        echo VITE_FIREBASE_API_KEY=your_firebase_api_key_here
    ) > .env
    echo [✓] .env file created
) else (
    echo [✓] .env file exists
)

if not exist client\.env.local (
    echo [WARNING] client\.env.local file not found. Creating...
    (
        echo VITE_API_URL=http://localhost:5000
        echo VITE_FIREBASE_API_KEY=your_firebase_api_key_here
        echo VITE_FIREBASE_AUTH_DOMAIN=re-inventory-api.firebaseapp.com
        echo VITE_FIREBASE_PROJECT_ID=re-inventory-api
        echo VITE_FIREBASE_STORAGE_BUCKET=re-inventory-api.appspot.com
    ) > client\.env.local
    echo [✓] client\.env.local file created
) else (
    echo [✓] client\.env.local file exists
)
echo [✓] Environment configuration ready
echo.

echo [4/5] Database setup
if exist .env (
    for /f "skip=1 tokens=1,2 delims==" %%a in ('findstr /b "DB_NAME DB_USER DB_HOST DB_PORT DB_PASSWORD" .env') do (
        if "%%a"=="DB_NAME" set DB_NAME=%%b
        if "%%a"=="DB_USER" set DB_USER=%%b
        if "%%a"=="DB_HOST" set DB_HOST=%%b
        if "%%a"=="DB_PORT" set DB_PORT=%%b
        if "%%a"=="DB_PASSWORD" set DB_PASSWORD=%%b
    )
    if not defined DB_NAME set DB_NAME=mern_dashboard
    if not defined DB_USER set DB_USER=postgres
    if not defined DB_HOST set DB_HOST=localhost
    if not defined DB_PORT set DB_PORT=5432

    echo [INFO] Checking database %DB_NAME%...
    set PGPASSWORD=%DB_PASSWORD%
    psql -h %DB_HOST% -U %DB_USER% -p %DB_PORT% -lqt | findstr /i /c:"%DB_NAME%" >nul
    if errorlevel 1 (
        echo [INFO] Database %DB_NAME% not found, creating...
        createdb -h %DB_HOST% -U %DB_USER% -p %DB_PORT% %DB_NAME%
        if errorlevel 1 (
            echo [ERROR] Failed to create database %DB_NAME%. Create it manually and rerun.
            pause
            exit /b 1
        ) else (
            echo [✓] Database %DB_NAME% created
        )
    ) else (
        echo [✓] Database %DB_NAME% already exists
    )
    set PGPASSWORD=
) else (
    echo [WARNING] .env not found; cannot auto-check/create PostgreSQL database.
)

echo [WARNING] Make sure PostgreSQL is running on localhost:5432
echo [WARNING] Database: mern_dashboard (will be created by Sequelize)
echo.

echo ============================================================
echo [✓] Setup Complete! Starting application...
echo ============================================================
echo.
echo [INFO] Server URLs:
echo   Backend:  http://localhost:5000
echo   Frontend: http://localhost:5173
echo.
echo [INFO] Default Credentials:
echo   Email:    admin@el-raed.com
echo   Password: Password123!
echo.
echo [WARNING] IMPORTANT:
echo   - Change this password immediately after first login!
echo   - Update credentials in the application settings
echo.
echo Press Ctrl+C to stop the servers
echo.

REM Start backend in one window
start cmd /k "npm run dev"

REM Wait a moment for backend to start, then start frontend
timeout /t 3 /nobreak

start cmd /k "cd client && npm run dev"

echo [INFO] Both servers are starting in separate windows...
pause
