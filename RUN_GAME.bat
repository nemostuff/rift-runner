@echo off
setlocal
cd /d "%~dp0"
if not exist "dist\index.html" (echo Build missing. Run npm ci and npm run build first. & pause & exit /b 1)
where python.exe >nul 2>nul && python -c "import http.server" >nul 2>nul && goto python
where py.exe >nul 2>nul && py -3 -c "import http.server" >nul 2>nul && goto py
where node.exe >nul 2>nul && goto node
echo Install Python 3 or Node.js, then reopen this file.
pause
exit /b 1
:python
start "" "http://127.0.0.1:8077"
python -m http.server 8077 --bind 127.0.0.1 --directory dist
exit /b
:py
start "" "http://127.0.0.1:8077"
py -3 -m http.server 8077 --bind 127.0.0.1 --directory dist
exit /b
:node
node serve.mjs
