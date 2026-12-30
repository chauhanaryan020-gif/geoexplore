@echo off
setlocal EnableExtensions
cd /d "%~dp0"

echo ==================================================
echo   GeoExplore - Starting All Services
echo ==================================================
echo.

REM 1. Ensure XAMPP MySQL (port 3306) is running if installed
netstat -ano | findstr ":3306 " | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
    if exist "C:\xampp\mysql\bin\mysqld.exe" (
        echo [1/5] Starting MySQL on port 3306...
        start "GeoExplore MySQL (3306)" /D "C:\xampp\mysql\bin" cmd /k "mysqld.exe --defaults-file=C:\xampp\mysql\bin\my.ini"
        timeout /t 3 /nobreak >nul
    ) else (
        echo [1/5] MySQL not detected on port 3306. Ensure your MySQL server is running.
    )
) else (
    echo [1/5] MySQL is already listening on port 3306.
)

REM 2. Start Node.js Backend (port 5000)
echo [2/5] Starting Node.js Backend on port 5000...
start "GeoExplore Backend (5000)" /D "%~dp0backend" cmd /k "node src/server.js"

REM 3. Start Python AI Service (port 8000)
echo [3/5] Starting Python AI Service on port 8000...
if exist "%~dp0ai-service\.venv\Scripts\python.exe" (
    start "GeoExplore Python AI (8000)" /D "%~dp0ai-service" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"
) else (
    python -c "import uvicorn" >nul 2>&1
    if not errorlevel 1 (
        start "GeoExplore Python AI (8000)" /D "%~dp0ai-service" cmd /k "python -m uvicorn app.main:app --reload --port 8000"
    ) else (
        py -c "import uvicorn" >nul 2>&1
        if not errorlevel 1 (
            start "GeoExplore Python AI (8000)" /D "%~dp0ai-service" cmd /k "py -m uvicorn app.main:app --reload --port 8000"
        ) else (
            start "GeoExplore Python AI (8000)" /D "%~dp0ai-service" cmd /k "echo [GeoExplore] Python or uvicorn is not installed yet. & echo Install Python 3.10+ and run: pip install -r requirements.txt & echo Note: Backend Node fallback recommender will handle requests on port 5000."
        )
    )
)

REM 4. Build frontend dist if missing, then start Vite Preview (port 5173)
if not exist "%~dp0frontend\dist\index.html" (
    echo [4/5] Building frontend production bundle...
    call npm.cmd --prefix "%~dp0frontend" run build
)
echo [4/5] Starting Frontend Preview on port 5173...
start "GeoExplore Frontend (5173)" /D "%~dp0frontend" cmd /k "npm.cmd run preview"

REM 5. Start Serveo HTTPS Tunnel for mobile / remote devices
where ssh >nul 2>&1
if not errorlevel 1 (
    echo [5/5] Starting Serveo HTTPS Tunnel...
    timeout /t 2 /nobreak >nul
    start "GeoExplore Serveo Tunnel (HTTPS)" cmd /k "ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=NUL -o ServerAliveInterval=30 -R 80:localhost:5173 serveo.net"
) else (
    echo [5/5] OpenSSH not found; skipping Serveo tunnel.
)

echo.
echo ==================================================
echo   GeoExplore windows launched!
echo   - Local App:   http://localhost:5173
echo   - Backend API: http://localhost:5000/api/health
echo   - Python AI:   http://localhost:8000/health
echo   - Mobile URL:  Check the "GeoExplore Serveo Tunnel" window
echo.
echo   Close each terminal window to stop that service.
echo ==================================================
timeout /t 5 /nobreak >nul
endlocal
