@echo off
cd /d "%~dp0"
start "" /b powershell.exe -NoProfile -Command "Start-Sleep -Seconds 1; Start-Process 'http://127.0.0.1:4311'"
node server.js
pause
