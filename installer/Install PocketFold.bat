@echo off
title Install PocketFold
if not exist "%~dp0app\install.ps1" goto unzip
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0app\install.ps1"
if errorlevel 1 (pause & exit /b 1)
exit /b 0
:unzip
echo Unzip the whole PocketFold zip first, then start this file again.
pause
exit /b 1
