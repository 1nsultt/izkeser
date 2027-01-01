@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Install Node.js to launch CaseOfDay. https://nodejs.org/
 pause
 exit /b 1
)
node scripts\serve.mjs --open
if errorlevel 1 pause
