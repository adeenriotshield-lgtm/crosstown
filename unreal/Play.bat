@echo off
setlocal
cd /d "%~dp0"
if "%UE%"=="" for /f "tokens=2,*" %%a in ('reg query "HKLM\SOFTWARE\EpicGames\Unreal Engine\5.8" /v InstalledDirectory 2^>nul ^| find "InstalledDirectory"') do set "UE=%%b"
if "%UE%"=="" set "UE=C:\Program Files\Epic Games\UE_5.8"
start "" "%UE%\Engine\Binaries\Win64\UnrealEditor.exe" "%~dp0Crosstown.uproject" -game -fullscreen -ResX=1920 -ResY=1080
