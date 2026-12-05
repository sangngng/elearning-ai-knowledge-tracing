@echo off
rem Uploads the CO2003 lecture slides in materials\CO2003 to the 15 sessions of the demo class.
rem Run after start-dev.bat and load-demo-data.bat. Safe to run again: files already uploaded are skipped.
cd /d "%~dp0.."
node scripts\load_materials.mjs %*
pause
