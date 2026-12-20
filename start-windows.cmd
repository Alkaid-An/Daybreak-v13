@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Please install Node.js 24 from https://nodejs.org/
 pause
 exit /b 1
)
echo Open http://127.0.0.1:3000/ in your browser after startup.
echo Keep this window open. Press Ctrl+C to stop the server.
node server.mjs
pause
