@echo off
rem Dua database demo (dacn_demo_pg / elearning) ve du lieu mau ban dau, roi mo lai he thong.
rem Khong dung den database cu elearning_postgres. Khong xoa container hay volume nao.
rem Ban sao truoc khi reset nam trong .local\du-lieu-truoc-reset (chi giu lan gan nhat).
setlocal EnableDelayedExpansion
title Reset du lieu mau DACN
set "ROOT=%~dp0"
set "UP=%ROOT%backend\uploads"
set "BK=%ROOT%.local\du-lieu-truoc-reset"
set "TMPK=%TEMP%\dacn-reset-keys.txt"
set "PSQL=docker exec dacn_demo_pg psql -h 127.0.0.1 -U postgres -v ON_ERROR_STOP=1 -q"

echo === RESET DU LIEU VE BAN MAU BAN DAU ===
echo.
echo Se MAT moi thu da nhap, sua, xoa tren web: diem danh, diem, bai kiem tra,
echo tai khoan moi, slide tu tai len, lich su chat.
echo Sau do co lai: 10 tai khoan, 10 buoi hoc, 10 tai lieu mau.
echo.
set "TRALOI="
set /p "TRALOI=Go RESET (chu hoa) roi Enter de tiep tuc, go gi khac de huy: "
if not "!TRALOI!"=="RESET" (
  echo.
  echo Da huy. Khong co gi thay doi.
  if not defined DACN_NO_PAUSE pause
  exit /b 2
)
set "NGOAI_PAUSE=%DACN_NO_PAUSE%"
set "DACN_NO_PAUSE=1"
echo.

echo [1/6] Tat he thong...
docker info >nul 2>&1
if errorlevel 1 (
  set "ERR=Docker Desktop chua chay. Hay mo Docker Desktop, doi Engine running, roi chay lai."
  goto fail
)
call "%ROOT%tat-he-thong.bat" >nul
docker start dacn_demo_pg >nul
if errorlevel 1 (
  set "ERR=Khong mo duoc database dacn_demo_pg."
  goto fail
)
set /a N=0
:wait_db
%PSQL% -d postgres -c "select 1" >nul 2>&1
if not errorlevel 1 goto db_ok
set /a N+=1
if !N! GEQ 30 (
  set "ERR=Database khong san sang sau 60 giay."
  goto fail
)
ping -n 3 127.0.0.1 >nul
goto wait_db
:db_ok

echo [2/6] Sao luu du lieu hien tai...
%PSQL% -d elearning -At -c "select storage_key from session_materials where storage_key is not null" > "%TMPK%"
if errorlevel 1 (
  set "ERR=Khong doc duoc danh sach tai lieu. Chua thay doi gi."
  goto fail
)
if exist "%BK%.moi" rd /s /q "%BK%.moi"
mkdir "%BK%.moi\uploads"
docker exec dacn_demo_pg pg_dump -U postgres -Fc -f /tmp/truoc-reset.dump elearning
if errorlevel 1 (
  set "ERR=Khong sao luu duoc database. Chua thay doi gi."
  goto fail
)
docker cp -q dacn_demo_pg:/tmp/truoc-reset.dump "%BK%.moi\elearning.dump"
if errorlevel 1 (
  set "ERR=Khong chep duoc ban sao luu. Chua thay doi gi."
  goto fail
)

echo [3/6] Tao database mau...
rem Tao xong ban moi moi thay ban cu, nen neu loi thi du lieu cu van con.
docker cp -q "%ROOT%backend\db\schema.sql" dacn_demo_pg:/tmp/schema.sql
if errorlevel 1 (
  set "ERR=Khong chep duoc schema.sql. Chua thay doi gi."
  goto fail
)
docker cp -q "%ROOT%scripts\demo_seed_CO2003.sql" dacn_demo_pg:/tmp/seed.sql
if errorlevel 1 (
  set "ERR=Khong chep duoc demo_seed_CO2003.sql. Chua thay doi gi."
  goto fail
)
%PSQL% -d postgres -c "set client_min_messages=warning" -c "drop database if exists elearning_moi" -c "create database elearning_moi"
if errorlevel 1 (
  set "ERR=Khong tao duoc database moi. Du lieu cu van con."
  goto fail
)
%PSQL% -d elearning_moi -c "set client_min_messages=warning" -f /tmp/schema.sql -f /tmp/seed.sql
if errorlevel 1 (
  set "ERR=Khong nap duoc du lieu mau. Du lieu cu van con."
  goto fail
)
%PSQL% -d postgres -c "drop database elearning with (force)" -c "alter database elearning_moi rename to elearning"
if errorlevel 1 (
  set "ERR=Khong thay duoc database. Ban sao luu nam trong .local\du-lieu-truoc-reset.moi"
  goto fail
)
rem Chuyen file slide cua database vua reset vao ban sao luu. File khac de nguyen.
for /f "usebackq delims=" %%K in ("%TMPK%") do if exist "%UP%\%%~nxK" move /y "%UP%\%%~nxK" "%BK%.moi\uploads\" >nul
del "%TMPK%" >nul 2>&1
if exist "%BK%" rd /s /q "%BK%"
move "%BK%.moi" "%BK%" >nul

echo [4/6] Mo lai he thong...
set "DACN_CHI_MO=1"
call "%ROOT%mo-he-thong.bat"
if errorlevel 1 (
  set "ERR=Database da ve ban mau, nhung chua mo duoc he thong. Xem loi phia tren."
  goto fail
)
set "DACN_CHI_MO="

echo [5/6] Nap 10 slide...
pushd "%ROOT%"
node scripts\load_materials.mjs
set "KQ=!errorlevel!"
popd
if not "!KQ!"=="0" (
  set "ERR=Nap slide bi loi. Xem dong loi phia tren."
  goto fail
)
set "DEM="
for /f %%A in ('docker exec dacn_demo_pg psql -h 127.0.0.1 -U postgres -d elearning -At -F/ -c "select count(*),count(*) filter (where exists (select 1 from document_chunks c where c.material_id=m.id)) from session_materials m"') do set "DEM=%%A"
if not "!DEM!"=="10/10" (
  set "ERR=Slide chua duoc index du. Tong so / da index: !DEM!"
  goto fail
)
echo       Du 10 tai lieu, chatbot doc duoc ca 10.

echo [6/6] Kiem tra chatbot va mo web...
call "%ROOT%mo-he-thong.bat"
if errorlevel 1 (
  set "ERR=Du lieu da ve ban mau, nhung he thong chua san sang. Xem loi phia tren."
  goto fail
)
echo RESET XONG. Du lieu da ve ban mau ban dau.
if not defined NGOAI_PAUSE pause
exit /b 0

:fail
echo.
echo LOI: !ERR!
echo.
if not defined NGOAI_PAUSE pause
exit /b 1
