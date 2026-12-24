@echo off
setlocal
cd /d "%~dp0"
call "%~dp0FindUnreal.bat"
if errorlevel 1 pause & exit /b 1
start "" "%UE%\Engine\Binaries\Win64\UnrealEditor.exe" "%~dp0Crosstown.uproject" -game -fullscreen -ResX=1920 -ResY=1080
