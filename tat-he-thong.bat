@echo off
rem Tat he thong do mo-he-thong.bat trong cung thu muc mo. Khong xoa du lieu, khong tat Ollama va Docker Desktop.
setlocal
if not defined DACN_PG set "DACN_PG=dacn_demo_pg"
set "DACN_SELF=%~dp0mo-he-thong.bat"
title Tat he thong DACN
echo === TAT HE THONG DACN ===
powershell -NoProfile -Command "$p=@(Get-CimInstance Win32_Process -Filter \"name='cmd.exe'\" | Where-Object { $_.CommandLine -and $_.CommandLine.IndexOf($env:DACN_SELF,[StringComparison]::OrdinalIgnoreCase) -ge 0 -and $_.CommandLine -match '\Wdacn-(ai|backend|web)\b' }); if(-not $p){'Khong co dich vu nao dang mo.'}else{ foreach($x in $p){ taskkill /T /F /PID $x.ProcessId | Out-Null }; 'Da tat '+$p.Count+' dich vu.' }"
docker stop %DACN_PG% >nul 2>&1
if errorlevel 1 (echo Database: chua tat duoc, co the Docker Desktop dang tat.) else (echo Da tat database. Du lieu van con.)
echo XONG.
if not defined DACN_NO_PAUSE pause
exit /b 0
