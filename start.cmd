@echo off
setlocal
set "PORTABLE_NODE=%USERPROFILE%\Downloads\node-portable\node-v22.21.1-win-x64"
if exist "%PORTABLE_NODE%\node.exe" set "PATH=%PORTABLE_NODE%;%PATH%"
cd /d "%~dp0"
call npm.cmd start
