@echo off
rem One click: wipes the local database, recreates the schema, loads the CO2003 demo data and the lecture slides.
rem WARNING: deletes ALL data in the local database (no confirmation). Needs Docker Desktop running.
rem The backend (start-dev.bat) is restarted by this file so that it reconnects to the new database.
setlocal
cd /d "%~dp0.."

docker info >nul 2>&1
if errorlevel 1 (
  echo Docker Desktop is not running. Open Docker Desktop, wait for "Engine running", then run this file again.
  pause
  exit /b 1
)

echo [1/5] Recreating the database...
docker compose down -v
docker compose up -d
if errorlevel 1 ( echo docker compose failed. & pause & exit /b 1 )

echo [2/5] Waiting for PostgreSQL to be healthy...
set TRIES=0
:wait
set /a TRIES+=1
for /f %%H in ('docker inspect -f "{{.State.Health.Status}}" elearning_postgres 2^>nul') do set HEALTH=%%H
if "%HEALTH%"=="healthy" goto ready
if %TRIES% GEQ 40 ( echo PostgreSQL did not become healthy in time. & pause & exit /b 1 )
timeout /t 2 /nobreak >nul
goto wait

:ready
echo [3/5] Loading the demo data...
docker exec -i elearning_postgres psql -U postgres -d elearning -v ON_ERROR_STOP=1 < scripts\demo_seed_CO2003.sql
if errorlevel 1 ( echo Loading the demo data failed. & pause & exit /b 1 )

echo [4/5] Restarting the backend...
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /r /c:":8080 .*LISTENING"') do taskkill /f /pid %%P >nul 2>&1
start "Backend (port 8080)" cmd /k "cd /d %cd%\backend && npm run dev"
set TRIES=0
:waitapi
set /a TRIES+=1
curl -s -o nul http://localhost:8080/health
if not errorlevel 1 goto apiready
if %TRIES% GEQ 30 ( echo The backend did not start in time. & pause & exit /b 1 )
timeout /t 2 /nobreak >nul
goto waitapi

:apiready
echo [5/5] Uploading the lecture slides...
node scripts\load_materials.mjs
echo.
echo Done. Press F5 in the browser (http://localhost:3000). Login: a.nguyen@hcmut.edu.vn or b.nguyen@hcmut.edu.vn, password Demo@2026
pause
