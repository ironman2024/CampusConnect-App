@echo off
echo Starting MentorMatch Backend Server...
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo Installing dependencies...
    npm install
    echo.
)

REM Check if dist folder exists for production build
if not exist "dist" (
    echo Building TypeScript...
    npm run build
    echo.
)

REM Start the development server
echo Starting development server on port 5002...
echo Backend will be available at:
echo - http://localhost:5002
echo - http://172.20.10.7:5002
echo - http://10.0.2.2:5002 (Android Emulator)
echo.
echo Press Ctrl+C to stop the server
echo.

npm run dev