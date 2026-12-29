@echo off
rem Tat he thong do mo-he-thong.bat mo. Khong xoa du lieu, khong dung Ollama va Docker Desktop.
setlocal
title Tat he thong DACN
echo === TAT HE THONG DACN ===
powershell -NoProfile -Command "$p=@(Get-CimInstance Win32_Process -Filter \"name='cmd.exe'\" | Where-Object { $_.CommandLine -match 'mo-he-thong\.bat\W+dacn-(ai|backend|web)' }); if(-not $p){'Khong co dich vu nao dang mo.'}; foreach($x in $p){ taskkill /T /F /PID $x.ProcessId | Out-Null }; 'Da tat '+$p.Count+' dich vu.'"
docker stop dacn_demo_pg >nul 2>&1
if errorlevel 1 (echo Database: chua tat duoc, co the Docker Desktop dang tat.) else (echo Da tat database. Du lieu van con.)
echo XONG.
if not defined DACN_NO_PAUSE pause
