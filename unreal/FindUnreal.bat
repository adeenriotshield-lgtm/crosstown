@echo off
rem Sets UE to the folder Unreal Engine is installed in. Setup.bat and Play.bat both use this.
if defined UE if exist "%UE%\Engine\Build\BatchFiles\Build.bat" exit /b 0
set "UE="
call :try "D:\UNreal\UE_5.8"
call :try "D:\UNreal"
for /f "tokens=2,*" %%a in ('reg query "HKLM\SOFTWARE\EpicGames\Unreal Engine\5.8" /v InstalledDirectory 2^>nul ^| find "InstalledDirectory"') do call :try "%%b"
for /d %%d in ("D:\UNreal\*") do call :try "%%~d"
for /d %%d in ("D:\UNreal\*") do for /d %%e in ("%%~d\*") do call :try "%%~e"
call :try "C:\Program Files\Epic Games\UE_5.8"
if defined UE exit /b 0
echo Unreal Engine was not found in D:\UNreal, or in the usual places.
echo.
echo This is what is in D:\UNreal. Please send Claude a picture of this window:
dir /b "D:\UNreal"
exit /b 1

:try
if defined UE exit /b 0
if exist "%~1\Engine\Build\BatchFiles\Build.bat" set "UE=%~1"
exit /b 0
