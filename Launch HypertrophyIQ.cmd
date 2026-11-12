@echo off
powershell.exe -NoProfile -File "%~dp0scripts\start-app.ps1"
if errorlevel 1 (
  pause
  exit /b 1
)
