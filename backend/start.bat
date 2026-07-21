@echo off
title Skyprime Hospitality API
echo.
echo ========================================
echo    SKYPRIME HOSPITALITY API LAUNCHER
echo ========================================
echo.

:: Check if venv exists
if not exist "venv\Scripts\activate.bat" (
    echo [*] Virtual environment not found. Creating one...
    python -m venv venv
    if errorlevel 1 (
        echo [ERROR] Failed to create virtual environment. Make sure Python is installed.
        pause
        exit /b 1
    )
    echo [OK] Virtual environment created.
    echo.
)

:: Activate venv
echo [*] Activating virtual environment...
call venv\Scripts\activate.bat
echo [OK] Virtual environment activated.
echo.

:: Install dependencies
echo [*] Installing dependencies...
pip install -r requirements.txt --quiet
if errorlevel 1 (
    echo [ERROR] Failed to install dependencies.
    pause
    exit /b 1
)
echo [OK] Dependencies installed.
echo.

:: Start the server
echo ========================================
echo    Starting server on port 8000...
echo    API Docs: http://localhost:8000/api/docs
echo    Press CTRL+C to stop
echo ========================================
echo.
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

pause
