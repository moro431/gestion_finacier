@echo off

REM ================================================================
REM   GESFIN - Full Cleanup Script (Removes Dependencies & Software)
REM ================================================================

REM Colors for output (Windows batch)
REM Note: Windows CMD has limited color support
set "RED=[91m"
set "GREEN=[92m"
set "YELLOW=[93m"
set "BLUE=[94m"
set "NC=[0m"

echo.
echo %RED%======================================================%NC%
echo %RED%  🗑️  GESFIN - Full Cleanup Script%NC%
echo %RED%======================================================%NC%
echo.

echo %YELLOW%⚠️  WARNING: This will remove all local dependencies and uninstall Node.js & PostgreSQL!%NC%
echo %YELLOW%   Make sure you have backups if needed.%NC%
echo.

set /p "REPLY=Continue? (y/N): "
if /i not "%REPLY%"=="y" (
    echo %BLUE%Cleanup cancelled.%NC%
    exit /b 0
)

echo.
echo %BLUE%🔍 Detected OS: windows%NC%
echo.

REM Step 1: Remove local project dependencies
echo %BLUE%🗑️  Step 1: Removing local project dependencies...%NC%
if exist node_modules rmdir /s /q node_modules 2>nul
if exist client\node_modules rmdir /s /q client\node_modules 2>nul
if exist package-lock.json del /f /q package-lock.json 2>nul
if exist pnpm-lock.yaml del /f /q pnpm-lock.yaml 2>nul
if exist yarn.lock del /f /q yarn.lock 2>nul
if exist .env del /f /q .env 2>nul
if exist client\.env.local del /f /q client\.env.local 2>nul
echo %GREEN%✓ Local dependencies removed%NC%
echo.

REM Step 2: Uninstall Node.js and PostgreSQL
echo %BLUE%🗑️  Step 2: Uninstalling Node.js and PostgreSQL...%NC%

echo %YELLOW%ℹ️  Using Chocolatey for Windows...%NC%
choco uninstall -y nodejs-lts postgresql 2>nul || (
    echo %RED%❌ Chocolatey uninstall failed. Please uninstall manually.%NC%
    echo %YELLOW%   - Node.js: https://nodejs.org/%NC%
    echo %YELLOW%   - PostgreSQL: https://www.postgresql.org/download/%NC%
)

echo %GREEN%✓ Software uninstallation attempted%NC%
echo.

REM Step 3: Verify removal
echo %BLUE%🔍 Step 3: Verifying removal...%NC%
where node >nul 2>nul
if %errorlevel% equ 0 (
    for /f "tokens=*" %%i in ('node -v') do set NODE_VER=%%i
    echo %RED%❌ Node.js still installed: %NODE_VER%%NC%
) else (
    echo %GREEN%✅ Node.js removed%NC%
)

where psql >nul 2>nul
if %errorlevel% equ 0 (
    for /f "tokens=*" %%i in ('psql --version') do set PG_VER=%%i
    echo %RED%❌ PostgreSQL still installed: %PG_VER%%NC%
) else (
    echo %GREEN%✅ PostgreSQL removed%NC%
)

echo.
echo %GREEN%======================================================%NC%
echo %GREEN%✅ Cleanup Complete!%NC%
echo %GREEN%======================================================%NC%
echo.

echo %BLUE%📋 Next steps:%NC%
echo %BLUE%   1. Run 'setup.bat' to reinstall everything%NC%
echo %BLUE%   2. Access your app at http://localhost:5000 (backend) and http://localhost:5173 (frontend)%NC%
echo.

echo %YELLOW%Happy coding! 🎉%NC%
echo.

pause