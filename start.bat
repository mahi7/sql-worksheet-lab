@echo off
cd /d "%~dp0"
echo Starting SQL Worksheet Lab...
echo Open http://127.0.0.1:8000/ in your browser.
where py >nul 2>&1
if %ERRORLEVEL% EQU 0 (
  py -3 server.py
) else (
  python server.py
)
pause
