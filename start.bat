@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Bitte zuerst Node.js installieren: https://nodejs.org & pause & exit /b 1)
start "" http://localhost:8080
node server.mjs
pause
