@echo off
rem Mo toan bo he thong DACN: database, dich vu AI, backend, web. Khong xoa du lieu.
rem Bam dup de mo. Bam dup tat-he-thong.bat de tat.
setlocal EnableDelayedExpansion
set "ROOT=%~dp0"
if "%~1"=="dacn-ai" goto run_ai
if "%~1"=="dacn-backend" goto run_backend
if "%~1"=="dacn-web" goto run_web

title Mo he thong DACN
echo === MO HE THONG DACN ===
echo.

echo [1/6] Kiem tra Docker Desktop...
docker info >nul 2>&1
if not errorlevel 1 goto docker_ok
echo       Docker Desktop chua chay. Dang mo, co the mat 1-2 phut...
if exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
set /a N=0
:wait_docker
ping -n 3 127.0.0.1 >nul
docker info >nul 2>&1
if not errorlevel 1 goto docker_ok
set /a N+=1
if !N! LSS 90 goto wait_docker
set "ERR=Docker Desktop chua san sang. Hay mo Docker Desktop, doi hien Engine running, roi chay lai file nay."
goto fail
:docker_ok

echo [2/6] Mo database...
docker start dacn_demo_pg >nul
if errorlevel 1 (
  set "ERR=Khong mo duoc database dacn_demo_pg. Xem dong loi phia tren."
  goto fail
)
set /a N=0
:wait_db
docker exec dacn_demo_pg psql -h 127.0.0.1 -U postgres -d elearning -c "select 1" >nul 2>&1
if not errorlevel 1 goto db_ok
set /a N+=1
if !N! GEQ 30 (
  set "ERR=Database khong san sang sau 60 giay."
  goto fail
)
ping -n 3 127.0.0.1 >nul
goto wait_db
:db_ok

echo [3/6] Kiem tra Ollama...
curl -s -f -m 5 -o nul http://127.0.0.1:11434/api/tags
if not errorlevel 1 goto ollama_ok
echo       Ollama chua chay. Dang mo...
if exist "%LOCALAPPDATA%\Programs\Ollama\ollama app.exe" start "" "%LOCALAPPDATA%\Programs\Ollama\ollama app.exe"
set /a N=0
:wait_ollama
ping -n 3 127.0.0.1 >nul
curl -s -f -m 5 -o nul http://127.0.0.1:11434/api/tags
if not errorlevel 1 goto ollama_ok
set /a N+=1
if !N! LSS 30 goto wait_ollama
set "ERR=Ollama khong tra loi. Hay mo Ollama tu Start menu roi chay lai file nay."
goto fail
:ollama_ok
curl -s -m 5 http://127.0.0.1:11434/api/tags | findstr /c:"qwen2.5:3b" >nul
if errorlevel 1 (
  set "ERR=Ollama chua co model. Hay chay lenh: ollama pull qwen2.5:3b"
  goto fail
)

echo [4/6] Mo dich vu AI, backend va web...
call :launch dacn-ai 8000 "DACN - AI service (8000)"
if errorlevel 1 goto fail
call :launch dacn-backend 8080 "DACN - Backend (8080)"
if errorlevel 1 goto fail
call :launch dacn-web 3000 "DACN - Web (3000)"
if errorlevel 1 goto fail

echo [5/6] Doi cac dich vu san sang...
call :wait_http "Dich vu AI" http://127.0.0.1:8000/health
if errorlevel 1 goto fail
call :wait_http "Backend" http://localhost:8080/health
if errorlevel 1 goto fail
call :wait_http "Web" http://localhost:3000
if errorlevel 1 goto fail

rem reset-du-lieu-mau.bat dat DACN_CHI_MO=1 de nap slide truoc khi hoi thu.
if defined DACN_CHI_MO exit /b 0

echo [6/6] Hoi thu chatbot mot cau de nap model...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; try { $b='http://localhost:8080'; $l=Invoke-RestMethod ($b+'/api/auth/login') -Method Post -ContentType 'application/json' -Body (@{email='b.nguyen@hcmut.edu.vn';password='Demo@2026'}|ConvertTo-Json) -TimeoutSec 30; $h=@{Authorization='Bearer '+$l.token}; $c=@((Invoke-RestMethod ($b+'/api/classes') -Headers $h -TimeoutSec 30).classes)[0].class_id; $r=Invoke-RestMethod ($b+'/api/classes/'+$c+'/assistant/ask') -Method Post -Headers $h -ContentType 'application/json' -Body (@{question='What is a linear list?'}|ConvertTo-Json) -TimeoutSec 170; if($r.refused){'      Chatbot chay duoc, nhung chua co tai lieu de tra loi. Hay nap lai slide.'; exit 0}; '      Chatbot tra loi duoc, mat '+$r.latency_ms+' ms.' } catch { '      LOI: '+$_; exit 1 }"
if errorlevel 1 (
  echo       Web van mo, nhung chatbot chua tra loi duoc. Xem cua so "DACN - AI service".
)

start "" http://localhost:3000
echo.
echo XONG. Web: http://localhost:3000   Mat khau: Demo@2026
echo   Sinh vien : b.nguyen@hcmut.edu.vn
echo   Giang vien: a.nguyen@hcmut.edu.vn
echo   Admin     : admin@hcmut.edu.vn
echo Dung dong 3 cua so "DACN - ..." khi dang dung. Muon tat: bam dup tat-he-thong.bat
echo.
if not defined DACN_NO_PAUSE pause
exit /b 0

:fail
echo.
echo LOI: !ERR!
echo.
if not defined DACN_NO_PAUSE pause
exit /b 1

rem --- %1 ma dich vu, %2 cong, %3 ten cua so
:launch
set "SVC=%~3"
powershell -NoProfile -Command "if(Get-CimInstance Win32_Process -Filter \"name='cmd.exe'\" | Where-Object { $_.CommandLine -match 'mo-he-thong\.bat\W+%~1' }){exit 0}else{exit 1}"
if not errorlevel 1 (
  echo       !SVC!: da mo san, bo qua.
  exit /b 0
)
netstat -ano | findstr /r /c:":%~2 .*LISTENING" >nul
if not errorlevel 1 (
  set "ERR=Cong %~2 dang bi chuong trinh khac dung, nen khong mo duoc !SVC!. Tat chuong trinh do roi chay lai."
  exit /b 1
)
start "%~3" cmd /k ""%~f0" %~1"
exit /b 0

rem --- %1 ten, %2 dia chi. Doi toi da khoang 2 phut.
:wait_http
set /a N=0
:wait_http_loop
curl -s -f -m 30 -o nul %~2
if not errorlevel 1 (
  echo       %~1: san sang.
  exit /b 0
)
set /a N+=1
if !N! GEQ 60 (
  set "ERR=%~1 khong san sang. Xem loi trong cua so DACN tuong ung, chay tat-he-thong.bat roi mo lai."
  exit /b 1
)
ping -n 3 127.0.0.1 >nul
goto wait_http_loop

:run_ai
rem Cau hinh nam trong ai_service\.env
title DACN - AI service (8000)
cd /d "%ROOT%ai_service"
set "PYTHONUTF8=1"
set "HF_HUB_OFFLINE=1"
.venv\Scripts\python.exe -c "import torch,sys; sys.exit(0 if torch.cuda.is_available() else 1)"
if errorlevel 1 (
  echo Khong thay card do hoa, chay BGE-M3 bang CPU.
  set "EMBEDDING_DEVICE=cpu"
)
.venv\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port 8000
exit /b

:run_backend
rem Cau hinh nam trong backend\.env
title DACN - Backend (8080)
cd /d "%ROOT%backend"
call npm.cmd run dev
exit /b

:run_web
title DACN - Web (3000)
cd /d "%ROOT%frontend"
set "NEXT_TELEMETRY_DISABLED=1"
call npm.cmd run dev
exit /b
