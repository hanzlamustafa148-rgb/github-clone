@echo off
title GitHub Clone
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install it from nodejs.org and try again.
  pause
  exit /b 1
)
if not exist backend\node_modules\.installed (
  echo First run: installing backend packages...
  cd backend
  call npm ci --no-audit --no-fund
  if errorlevel 1 goto failed
  echo ok> node_modules\.installed
  cd ..
)
if not exist frontend\dist\index.html (
  echo First run: building the website...
  cd frontend
  call npm ci --no-audit --no-fund
  if errorlevel 1 goto failed
  call npm run build
  if errorlevel 1 goto failed
  cd ..
)
set OPEN_BROWSER=1
node backend\index.js start
pause
exit /b 0

:failed
echo Setup failed. Check the error above and your internet connection, then try again.
pause
exit /b 1
