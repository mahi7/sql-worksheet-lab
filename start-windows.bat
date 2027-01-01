@echo off
cd /d "%~dp0"
echo.
echo SQL Worksheet Lab
echo Open http://127.0.0.1:5500/ in your browser after the server starts.
echo Press Ctrl+C to stop the local server.
echo.
where py >nul 2>&1
if not errorlevel 1 (
    py -m http.server 5500 --bind 127.0.0.1
    goto end
)
where python >nul 2>&1
if not errorlevel 1 (
    python -m http.server 5500 --bind 127.0.0.1
    goto end
)
echo Python 3 was not found. Install Python 3 or use VS Code Live Server.
:end
pause
