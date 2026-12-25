@echo off
rem Builds changed game code, then starts the game. No city import.
setlocal
cd /d "%~dp0"
call "%~dp0FindUnreal.bat"
if errorlevel 1 pause & exit /b 1
echo Building the game code. The game starts by itself when this is done...
call "%UE%\Engine\Build\BatchFiles\Build.bat" CrosstownEditor Win64 Development "-Project=%~dp0Crosstown.uproject" -WaitMutex > Saved\build.txt 2>&1
if errorlevel 1 (
  echo The build failed. The last lines of it:
  powershell -NoProfile -Command "Get-Content -LiteralPath 'Saved\build.txt' -Tail 25"
  pause & exit /b 1
)
call "%~dp0Play.bat"
