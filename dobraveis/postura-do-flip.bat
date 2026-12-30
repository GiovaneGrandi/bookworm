@echo off
rem Diz ao emulador do Flip se ele está aberto ou meio dobrado. Dois cliques trocam de um para o outro.
rem Uso: postura-do-flip.bat [aberto|meio]
rem Por que existe: neste aparelho virtual, o Android 16 informa a dobra um passo fora do lugar.
rem Aberto, diz que não há dobra; meio dobrado pelos botões da barra lateral, diz que está aberto.
setlocal
if not defined ANDROID_HOME set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
set "PATH=%ANDROID_HOME%\platform-tools;%PATH%"
set "DOBRA=hinge-[0,1318,1080,1319]"

adb wait-for-device
:esperar
adb shell getprop sys.boot_completed 2>nul | findstr /b "1" >nul
if errorlevel 1 (
  ping -n 3 127.0.0.1 >nul
  goto :esperar
)
rem Só no aparelho do Flip: nos outros, esta dobra não existe.
adb emu avd name 2>nul | findstr /c:"BookWorm_Flip_API36" >nul
if errorlevel 1 (
  echo [x] O emulador ligado não é o BookWorm_Flip_API36.
  exit /b 1
)

set "POSTURA=flat"
if /i "%~1"=="meio" set "POSTURA=half-opened"
if "%~1"=="" (
  adb shell settings get global display_features | findstr /c:"-flat" >nul
  if not errorlevel 1 set "POSTURA=half-opened"
)
adb shell "settings put global display_features '%DOBRA%-%POSTURA%'"
if "%POSTURA%"=="flat" (echo Flip aberto.) else (echo Flip meio dobrado.)
