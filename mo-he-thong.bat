@echo off
rem Mo toan bo he thong: database, dich vu AI, backend, web. Khong xoa du lieu.
rem Lan dau tren may moi: tu tao database mau, tao file .env, cai thu vien npm va nap slide.
rem Tat: tat-he-thong.bat. Dua du lieu ve ban mau: reset-du-lieu-mau.bat.
rem Doi ten container hoac cong bang bien moi truong: DACN_PG, DACN_PG_PORT, DACN_AI_PORT, DACN_API_PORT, DACN_WEB_PORT.
setlocal EnableDelayedExpansion
set "ROOT=%~dp0"
set "DACN_SELF=%~f0"
if not defined DACN_PG set "DACN_PG=dacn_demo_pg"
if not defined DACN_PG_PORT set "DACN_PG_PORT=5433"
if not defined DACN_AI_PORT set "DACN_AI_PORT=8000"
if not defined DACN_API_PORT set "DACN_API_PORT=8080"
if not defined DACN_WEB_PORT set "DACN_WEB_PORT=3000"
set "DB=postgresql://postgres:postgres@127.0.0.1:%DACN_PG_PORT%/elearning"
set "PSQL=docker exec %DACN_PG% psql -h 127.0.0.1 -U postgres -v ON_ERROR_STOP=1 -q"
rem Ban khong co dau = de dung trong for /f.
set "PSQLF=docker exec %DACN_PG% psql -h 127.0.0.1 -U postgres -q"
set "PY=%ROOT%ai_service\.venv\Scripts\python.exe"
if "%~1"=="dacn-ai" goto run_ai
if "%~1"=="dacn-backend" goto run_backend
if "%~1"=="dacn-web" goto run_web
if "%~1"=="dacn-nap-mau" goto nap_mau

title Mo he thong DACN
echo === MO HE THONG DACN ===
echo.

echo [1/7] Kiem tra Docker Desktop...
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
set "ERR=Docker Desktop chua san sang. Hay cai va mo Docker Desktop, doi hien Engine running, roi chay lai file nay."
goto fail
:docker_ok

echo [2/7] Kiem tra Node.js, Python, Ollama...
where node >nul 2>&1
if errorlevel 1 (
  set "ERR=Chua co Node.js. Cai ban 20 tro len tu https://nodejs.org roi chay lai."
  goto fail
)
curl -s -f -m 5 -o nul http://127.0.0.1:11434/api/tags
if not errorlevel 1 goto ollama_ok
if not exist "%LOCALAPPDATA%\Programs\Ollama\ollama app.exe" (
  set "ERR=Chua co Ollama. Cai tu https://ollama.com/download, chay lenh: ollama pull qwen2.5:3b   roi chay lai file nay."
  goto fail
)
echo       Ollama chua chay. Dang mo...
start "" "%LOCALAPPDATA%\Programs\Ollama\ollama app.exe"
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
  set "ERR=Ollama chua co mo hinh. Chay lenh: ollama pull qwen2.5:3b   roi chay lai file nay."
  goto fail
)
"%PY%" -c "import importlib.util as u, sys; sys.exit(0 if all(u.find_spec(m) for m in ('torch', 'uvicorn', 'sentence_transformers', 'psycopg')) else 1)" >nul 2>&1
if errorlevel 1 (
  echo.
  echo LOI: Chua co moi truong Python cho dich vu AI. Mo Command Prompt, chay lan luot:
  echo   cd /d "%ROOT%ai_service"
  echo   python -m venv .venv
  echo   Neu co card NVIDIA, chay them dong nay de chatbot nhanh hon:
  echo   .venv\Scripts\python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cu126
  echo   .venv\Scripts\python.exe -m pip install -r requirements.txt
  echo Cai xong, bam dup lai mo-he-thong.bat.
  echo.
  if not defined DACN_NO_PAUSE pause
  exit /b 1
)
call :co_bge
if errorlevel 1 (
  echo       Tai mo hinh BGE-M3, khoang 2,3 GB, chi lan dau...
  "%PY%" -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('BAAI/bge-m3', device='cpu')"
  if errorlevel 1 (
    set "ERR=Khong tai duoc BGE-M3. Kiem tra mang roi chay lai."
    goto fail
  )
)

echo [3/7] Kiem tra file .env va thu vien npm...
if not exist "%ROOT%backend\.env" (
  echo       Tao backend\.env
  > "%ROOT%backend\.env" (
    echo PORT=8080
    echo DATABASE_URL=%DB%
    echo CORS_ORIGIN=http://localhost:3000,http://localhost:3010
    echo AI_SERVICE_URL=http://127.0.0.1:8000
  )
  powershell -NoProfile -Command "$b=New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); 'JWT_SECRET='+[BitConverter]::ToString($b).Replace('-','')" >> "%ROOT%backend\.env"
  findstr /b /c:"JWT_SECRET=" "%ROOT%backend\.env" >nul
  if errorlevel 1 (
    del "%ROOT%backend\.env"
    set "ERR=Khong tao duoc JWT_SECRET cho backend\.env."
    goto fail
  )
)
if not exist "%ROOT%ai_service\.env" (
  echo       Tao ai_service\.env
  set "DEV=cpu"
  "%PY%" -c "import torch,sys; sys.exit(0 if torch.cuda.is_available() else 1)"
  if not errorlevel 1 set "DEV=cuda"
  > "%ROOT%ai_service\.env" (
    echo DATABASE_URL=%DB%
    echo EMBEDDING_DEVICE=!DEV!
  )
)
for %%D in (backend frontend) do if not exist "%ROOT%%%D\node_modules" (
  echo       Cai thu vien cho %%D...
  pushd "%ROOT%%%D"
  call npm.cmd ci --no-audit --no-fund
  if errorlevel 1 (
    popd
    set "ERR=npm ci trong thu muc %%D bi loi. Xem loi phia tren."
    goto fail
  )
  popd
)

echo [4/7] Mo database...
docker container inspect %DACN_PG% >nul 2>&1
if errorlevel 1 (
  echo       Tao container %DACN_PG%, chi lan dau...
  docker run -d --name %DACN_PG% -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=elearning -p 127.0.0.1:%DACN_PG_PORT%:5432 -v %DACN_PG%_data:/var/lib/postgresql/data pgvector/pgvector:pg15 >nul
) else (
  docker start %DACN_PG% >nul
)
if errorlevel 1 (
  set "ERR=Khong mo duoc database %DACN_PG%. Xem dong loi phia tren."
  goto fail
)
call :wait_db
if errorlevel 1 goto fail
set "CO_BANG="
for /f %%A in ('%PSQLF% -d elearning -At -c "select to_regclass('public.course_sessions') is not null"') do set "CO_BANG=%%A"
if "!CO_BANG!"=="t" goto db_ok
if not "!CO_BANG!"=="f" (
  set "ERR=Khong doc duoc database elearning."
  goto fail
)
echo       Database con trong. Nap du lieu mau...
call :tao_db_mau
if errorlevel 1 goto fail
:db_ok

echo [5/7] Mo dich vu AI, backend va web...
call :launch dacn-ai %DACN_AI_PORT% "DACN - AI service (%DACN_AI_PORT%)"
if errorlevel 1 goto fail
call :launch dacn-backend %DACN_API_PORT% "DACN - Backend (%DACN_API_PORT%)"
if errorlevel 1 goto fail
call :launch dacn-web %DACN_WEB_PORT% "DACN - Web (%DACN_WEB_PORT%)"
if errorlevel 1 goto fail
call :wait_http "Dich vu AI" http://127.0.0.1:%DACN_AI_PORT%/health
if errorlevel 1 goto fail
call :wait_http "Backend" http://localhost:%DACN_API_PORT%/health
if errorlevel 1 goto fail
call :wait_http "Web" http://localhost:%DACN_WEB_PORT%
if errorlevel 1 goto fail

echo [6/7] Kiem tra tai lieu cua chatbot...
call :dem_slide
if "!TONG!"=="0" (
  echo       Chua co slide. Dang nap...
  pushd "%ROOT%"
  node scripts\load_materials.mjs --api http://localhost:%DACN_API_PORT%
  if errorlevel 1 (
    popd
    set "ERR=Nap slide bi loi. Xem dong loi phia tren."
    goto fail
  )
  popd
  call :dem_slide
  if not "!THIEU!"=="0" (
    set "ERR=Da nap !TONG! tai lieu nhung !THIEU! tai lieu chua duoc index. Xem cua so DACN - AI service."
    goto fail
  )
)
if "!TONG!"=="" (
  set "ERR=Khong dem duoc tai lieu trong database."
  goto fail
)
if "!THIEU!"=="0" (
  echo       Co !TONG! tai lieu, chatbot doc duoc het.
) else (
  echo       CANH BAO: !THIEU! trong !TONG! tai lieu chua duoc index, chatbot se khong dung cac tai lieu do.
)

echo [7/7] Hoi thu chatbot mot cau de nap mo hinh...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; try { $b='http://localhost:%DACN_API_PORT%'; $l=Invoke-RestMethod ($b+'/api/auth/login') -Method Post -ContentType 'application/json' -Body (@{email='b.nguyen@hcmut.edu.vn';password='Demo@2026'}|ConvertTo-Json) -TimeoutSec 30; $h=@{Authorization='Bearer '+$l.token}; $c=@((Invoke-RestMethod ($b+'/api/classes') -Headers $h -TimeoutSec 30).classes)[0].class_id; $r=Invoke-RestMethod ($b+'/api/classes/'+$c+'/assistant/ask') -Method Post -Headers $h -ContentType 'application/json' -Body (@{question='What is a linear list?'}|ConvertTo-Json) -TimeoutSec 170; if($r.refused){'      Chatbot chay duoc, nhung khong tim thay cau tra loi trong tai lieu.'; exit 0}; '      Chatbot tra loi duoc, mat '+$r.latency_ms+' ms.' } catch { '      LOI: '+$_; exit 1 }"
if errorlevel 1 (
  echo       Web van mo, nhung chatbot chua tra loi duoc. Xem cua so "DACN - AI service".
)

if not defined DACN_NO_BROWSER start "" http://localhost:%DACN_WEB_PORT%
echo.
echo XONG. Web: http://localhost:%DACN_WEB_PORT%   Mat khau: Demo@2026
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

rem --- reset-du-lieu-mau.bat goi phan nay. Container phai dang chay.
:nap_mau
call :wait_db
if not errorlevel 1 call :tao_db_mau
if errorlevel 1 (
  echo LOI: !ERR!
  exit /b 1
)
exit /b 0

:wait_db
set /a N=0
:wait_db_loop
%PSQL% -d postgres -c "select 1" >nul 2>&1
if not errorlevel 1 exit /b 0
set /a N+=1
if !N! GEQ 45 (
  set "ERR=Database khong san sang sau 90 giay."
  exit /b 1
)
ping -n 3 127.0.0.1 >nul
goto wait_db_loop

rem --- Nap vao database tam elearning_moi, thanh cong moi thay elearning, nen loi giua chung khong mat du lieu.
:tao_db_mau
docker cp -q "%ROOT%backend\db\schema.sql" %DACN_PG%:/tmp/schema.sql
if errorlevel 1 (
  set "ERR=Khong chep duoc schema.sql. Du lieu cu van con."
  exit /b 1
)
docker cp -q "%ROOT%scripts\demo_seed_CO2003.sql" %DACN_PG%:/tmp/seed.sql
if errorlevel 1 (
  set "ERR=Khong chep duoc demo_seed_CO2003.sql. Du lieu cu van con."
  exit /b 1
)
%PSQL% -d postgres -c "set client_min_messages=warning" -c "drop database if exists elearning_moi" -c "create database elearning_moi"
if errorlevel 1 (
  set "ERR=Khong tao duoc database moi. Du lieu cu van con."
  exit /b 1
)
%PSQL% -d elearning_moi -c "set client_min_messages=warning" -f /tmp/schema.sql -f /tmp/seed.sql
if errorlevel 1 (
  set "ERR=Khong nap duoc du lieu mau. Du lieu cu van con."
  exit /b 1
)
%PSQL% -d postgres -c "set client_min_messages=warning" -c "drop database if exists elearning with (force)" -c "alter database elearning_moi rename to elearning"
if errorlevel 1 (
  set "ERR=Khong thay duoc database elearning."
  exit /b 1
)
exit /b 0

rem --- TONG: so tai lieu; THIEU: so tai lieu chua co doan nao trong document_chunks.
:dem_slide
set "TONG="
set "THIEU="
for /f "tokens=1,2 delims=/" %%A in ('%PSQLF% -d elearning -At -F/ -c "select count(*), count(*) filter (where not exists (select 1 from document_chunks c where c.material_id = m.id)) from session_materials m"') do (
  set "TONG=%%A"
  set "THIEU=%%B"
)
exit /b 0

rem --- 0 neu may da co BGE-M3
:co_bge
"%PY%" -c "from huggingface_hub import try_to_load_from_cache as t; import sys; h=lambda f: isinstance(t('BAAI/bge-m3', f), str); sys.exit(0 if h('modules.json') and h('tokenizer.json') and (h('model.safetensors') or h('pytorch_model.bin')) else 1)" >nul 2>&1
exit /b

rem --- %1 ma dich vu, %2 cong, %3 ten cua so
:launch
set "SVC=%~3"
powershell -NoProfile -Command "if(Get-CimInstance Win32_Process -Filter \"name='cmd.exe'\" | Where-Object { $_.CommandLine -and $_.CommandLine.IndexOf($env:DACN_SELF,[StringComparison]::OrdinalIgnoreCase) -ge 0 -and $_.CommandLine -match '\W%~1\b' }){exit 0}else{exit 1}"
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

rem --- Ba dich vu, moi dich vu mot cua so. Gia tri dat o day duoc uu tien hon file .env.
:run_ai
title DACN - AI service (%DACN_AI_PORT%)
cd /d "%ROOT%ai_service"
set "PYTHONUTF8=1"
set "DATABASE_URL=%DB%"
set "MATERIAL_STORAGE_DIR=%ROOT%backend\uploads"
set "EMBEDDING_DEVICE=cuda"
"%PY%" -c "import torch,sys; sys.exit(0 if torch.cuda.is_available() else 1)"
if errorlevel 1 (
  echo Khong thay card NVIDIA dung duoc, chay BGE-M3 bang CPU.
  set "EMBEDDING_DEVICE=cpu"
)
call :co_bge
if not errorlevel 1 set "HF_HUB_OFFLINE=1"
"%PY%" -m uvicorn api.main:app --host 127.0.0.1 --port %DACN_AI_PORT%
exit /b

:run_backend
title DACN - Backend (%DACN_API_PORT%)
cd /d "%ROOT%backend"
set "PORT=%DACN_API_PORT%"
set "DATABASE_URL=%DB%"
set "AI_SERVICE_URL=http://127.0.0.1:%DACN_AI_PORT%"
set "MATERIAL_STORAGE_DIR=%ROOT%backend\uploads"
set "CORS_ORIGIN=http://localhost:%DACN_WEB_PORT%,http://localhost:3010"
call npm.cmd run dev
exit /b

:run_web
title DACN - Web (%DACN_WEB_PORT%)
cd /d "%ROOT%frontend"
set "PORT=%DACN_WEB_PORT%"
set "NEXT_TELEMETRY_DISABLED=1"
set "NEXT_PUBLIC_API_URL=http://localhost:%DACN_API_PORT%"
call npm.cmd run dev
exit /b
