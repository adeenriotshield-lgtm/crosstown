@echo off
setlocal
cd /d "%~dp0"
call "%~dp0FindUnreal.bat"
if errorlevel 1 pause & exit /b 1
echo Using Unreal Engine in "%UE%"
if not exist Saved mkdir Saved
del Saved\setup.txt 2>nul

echo [1/3] Copying Unreal's people into the project...
if not exist "Content\Characters\Mannequins" for /f "delims=" %%d in ('dir /s /b /ad "%UE%\Templates\Mannequins" 2^>nul') do if exist "%%d\Meshes" if not exist "Content\Characters\Mannequins" robocopy "%%d" "Content\Characters\Mannequins" /e /njh /njs /ndl /nfl >nul

echo [2/3] Building the game code. The first time takes a while...
call "%UE%\Engine\Build\BatchFiles\Build.bat" CrosstownEditor Win64 Development -Project="%~dp0Crosstown.uproject" -WaitMutex > Saved\build.txt 2>&1
if errorlevel 1 (
  echo.
  echo The build failed. Please send Claude the file: "%~dp0Saved\build.txt"
  echo The last lines of it:
  powershell -NoProfile -Command "Get-Content -LiteralPath 'Saved\build.txt' -Tail 25"
  pause & exit /b 1
)

echo [3/3] Bringing in the city. The first time takes a while...
"%UE%\Engine\Binaries\Win64\UnrealEditor-Cmd.exe" "%~dp0Crosstown.uproject" -ExecutePythonScript="%~dp0Content\Python\setup_crosstown.py" -unattended -nosplash -nopause > Saved\import.txt 2>&1
findstr /b /c:"ok" Saved\setup.txt >nul 2>&1
if errorlevel 1 (
  echo.
  echo The import failed. Please send Claude these files from "%~dp0Saved" : setup.txt and import.txt
  if exist Saved\setup.txt type Saved\setup.txt
  pause & exit /b 1
)
echo.
echo Done. Run Play.bat to play, or open Crosstown.uproject to look around in the editor.
pause
