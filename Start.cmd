@echo off
cd /d "%~dp0"
if not exist .env copy .env.example .env >nul
findstr /r "^GC_PROJECT_KEY=." .env >nul || goto keys
findstr /r "^GEMINI_API_KEY=." .env >nul || goto keys
docker info >nul 2>&1
if errorlevel 1 (
 echo Starting Docker Desktop...
 docker desktop start
)
docker compose up --build --wait --wait-timeout 180 || goto fail
start "" http://127.0.0.1:4311
echo Open http://127.0.0.1:4311 and check the Gateway indicator.
pause
exit /b
:keys
echo Add both keys in Notepad, save, then run Start.cmd again.
start "" notepad.exe "%cd%\.env"
exit /b
:fail
echo HalluciTrace did not start correctly. Check for exited or unhealthy services below.
docker compose ps -a
echo In Docker Desktop open Containers, then hallucitrace to see startup errors.
echo Keep this window open for troubleshooting. Do not share keys or raw logs.
pause
exit /b 1
