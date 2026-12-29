@echo off
rem Dua database demo ve du lieu mau ban dau, roi mo lai he thong bang mo-he-thong.bat.
rem Chi dung den database elearning trong container dacn_demo_pg. Khong xoa container hay volume nao.
rem Ban sao truoc khi reset nam trong .local\du-lieu-truoc-reset, chi giu lan gan nhat.
setlocal EnableDelayedExpansion
title Reset du lieu mau DACN
set "ROOT=%~dp0"
set "UP=%ROOT%backend\uploads"
set "BK=%ROOT%.local\du-lieu-truoc-reset"
if not defined DACN_PG set "DACN_PG=dacn_demo_pg"
set "KEYS=%TEMP%\%DACN_PG%-reset-keys.txt"

echo === RESET DU LIEU VE BAN MAU BAN DAU ===
echo.
echo Se MAT moi thu da nhap, sua, xoa tren web: diem danh, diem, bai kiem tra,
echo tai khoan moi, slide tu tai len, lich su chat.
echo Sau do co lai: 10 tai khoan, 10 buoi hoc, 10 tai lieu mau.
echo.
set "TRALOI="
set /p "TRALOI=Go RESET (chu hoa) roi Enter de tiep tuc, go gi khac de huy: "
echo.
if not "!TRALOI!"=="RESET" (
  echo Da huy. Khong co gi thay doi.
  if not defined DACN_NO_PAUSE pause
  exit /b 2
)
set "KHONG_DUNG=%DACN_NO_PAUSE%"
set "DACN_NO_PAUSE=1"

echo [1/4] Tat he thong...
docker container inspect %DACN_PG% >nul 2>&1
if errorlevel 1 (
  set "ERR=Khong thay database %DACN_PG%. Hay mo Docker Desktop, hoac chay mo-he-thong.bat neu day la lan dau."
  goto fail
)
call "%ROOT%tat-he-thong.bat" >nul
docker start %DACN_PG% >nul
if errorlevel 1 (
  set "ERR=Khong mo duoc database %DACN_PG%."
  goto fail
)
set /a N=0
:wait_db
docker exec %DACN_PG% psql -h 127.0.0.1 -U postgres -d elearning -c "select 1" >nul 2>&1
if not errorlevel 1 goto db_ok
set /a N+=1
if !N! GEQ 45 (
  set "ERR=Database khong san sang sau 90 giay."
  goto fail
)
ping -n 3 127.0.0.1 >nul
goto wait_db
:db_ok

echo [2/4] Sao luu du lieu hien tai...
docker exec %DACN_PG% psql -h 127.0.0.1 -U postgres -d elearning -At -c "select storage_key from session_materials where storage_key is not null" > "%KEYS%"
if errorlevel 1 (
  set "ERR=Khong doc duoc danh sach tai lieu. Chua thay doi gi."
  goto fail
)
if exist "%BK%.moi" rd /s /q "%BK%.moi"
mkdir "%BK%.moi\uploads"
docker exec %DACN_PG% pg_dump -U postgres -Fc -f /tmp/truoc-reset.dump elearning
if errorlevel 1 (
  set "ERR=Khong sao luu duoc database. Chua thay doi gi."
  goto fail
)
docker cp -q %DACN_PG%:/tmp/truoc-reset.dump "%BK%.moi\elearning.dump"
if errorlevel 1 (
  set "ERR=Khong chep duoc ban sao luu. Chua thay doi gi."
  goto fail
)

echo [3/4] Nap du lieu mau...
call "%ROOT%mo-he-thong.bat" dacn-nap-mau
if errorlevel 1 (
  set "ERR=Khong reset duoc. Xem loi phia tren."
  goto fail
)
rem Chuyen file slide cua database vua reset vao ban sao luu. Cac file khac de nguyen.
for /f "usebackq delims=" %%K in ("%KEYS%") do if exist "%UP%\%%~nxK" move /y "%UP%\%%~nxK" "%BK%.moi\uploads\" >nul
del "%KEYS%" >nul 2>&1
if exist "%BK%" rd /s /q "%BK%"
move "%BK%.moi" "%BK%" >nul

echo [4/4] Mo lai he thong va nap slide...
echo.
call "%ROOT%mo-he-thong.bat"
if errorlevel 1 (
  set "ERR=Database da ve ban mau, nhung he thong chua san sang. Xem loi phia tren."
  goto fail
)
echo RESET XONG. Du lieu da ve ban mau ban dau.
if not defined KHONG_DUNG pause
exit /b 0

:fail
echo.
echo LOI: !ERR!
echo.
if not defined KHONG_DUNG pause
exit /b 1
