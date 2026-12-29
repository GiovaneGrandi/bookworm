@echo off
rem Abre o BookWorm no emulador: liga o AVD, espera o Android, sobe o Metro e abre o app.
rem Uso:  testar-no-emulador.bat           abre o projeto como um todo: a main com todos os PRs
rem                                        abertos, montada em ..\bw-todos; instala as dependências
rem                                        e recompila sozinho quando a parte nativa mudou
rem       testar-no-emulador.bat aqui      abre o código desta pasta, na branch em que ela estiver
rem       testar-no-emulador.bat build     força a recompilação (para mudança nativa que a
rem                                        verificação não vê, como em apps/app/android)
rem                                        (junto com aqui: testar-no-emulador.bat aqui build)
rem Outro aparelho: set BOOKWORM_AVD=<nome> antes de rodar. Os atalhos da pasta dobraveis\
rem fazem isso por você, um por modelo de celular dobrável.
chcp 65001 >nul
setlocal EnableDelayedExpansion

set "RAIZ=%~dp0"
set "AVD=BookWorm_API34"
if defined BOOKWORM_AVD set "AVD=%BOOKWORM_AVD%"
set "PACOTE=com.bookworm.app"
if not defined ANDROID_HOME set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
set "PATH=%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\emulator;%PATH%"

where adb >nul 2>&1 || (echo [x] adb não encontrado em %ANDROID_HOME%. & goto :falhou)

rem 0. Qual código o emulador recebe. Sem "aqui", o projeto como um todo: o integrar.mjs junta a
rem    main com os PRs abertos em ..\bw-todos (esta pasta não muda) e o resto deste script roda
rem    lá, pela cópia que veio junto. BOOKWORM_DENTRO marca essa segunda volta.
if defined BOOKWORM_DENTRO goto :codigo_escolhido
rem Um Metro já aberto pode estar entregando o código de outra pasta.
for /f "tokens=5" %%m in ('netstat -ano ^| findstr /r /c:":8081 .*LISTENING"') do taskkill /PID %%m /T /F >nul 2>&1
if /i "%~1"=="aqui" (
  echo [0/5] Usando o código desta pasta.
  shift
  goto :codigo_escolhido
)
echo [0/5] Juntando a main com todos os PRs abertos em ..\bw-todos...
where gh >nul 2>&1 || echo [!] Sem o gh, entra só a main. Instale e entre com: gh auth login
set "PASTA="
for /f "tokens=1,* delims==" %%a in ('node "%RAIZ%scripts\integrar.mjs"') do if "%%a"=="PASTA" set "PASTA=%%b"
if not defined PASTA goto :falhou
set "BOOKWORM_DENTRO=1"
call "!PASTA!\testar-no-emulador.bat" %*
exit /b !errorlevel!

:codigo_escolhido

rem 1. Emulador
emulator -list-avds 2>nul | findstr /x /c:"%AVD%" >nul || (
  echo [x] O aparelho virtual %AVD% não existe neste computador.
  echo     Crie-o pelo Device Manager do Android Studio. Os dobráveis: README, "Testar em dobráveis".
  goto :falhou
)
adb get-state >nul 2>&1
if not errorlevel 1 (
  rem Já há um emulador ligado: só serve se for o aparelho pedido.
  rem O console do emulador responde "nome\r\r\n": a comparação tolera o \r que sobra.
  set "MESMO="
  for /f "delims=" %%n in ('adb emu avd name 2^>nul ^| findstr /r /x /c:"%AVD%[^A-Za-z0-9_]*"') do set "MESMO=1"
  if not defined MESMO (
    set "ATUAL="
    for /f "delims=" %%n in ('adb emu avd name 2^>nul') do if not defined ATUAL set "ATUAL=%%n"
    echo [x] Já há outro emulador ligado. Feche-o e rode este atalho de novo.
    echo     Ligado agora: !ATUAL!
    goto :falhou
  )
)
adb get-state >nul 2>&1
if errorlevel 1 (
  echo [1/5] Ligando o emulador %AVD%...
  rem A GPU do PC (modo host, gfxstream) derruba o emulador de vez em quando ao trocar de tela
  rem (visto com NVIDIA no Windows, 22/11/2026). Por software é estável. Para testar com a
  rem GPU: set BOOKWORM_GPU=host antes de rodar o script.
  if not defined BOOKWORM_GPU set "BOOKWORM_GPU=swiftshader_indirect"
  start "Emulador BookWorm" /min emulator -avd %AVD% -no-boot-anim -no-snapshot -gpu !BOOKWORM_GPU!
) else (
  echo [1/5] Emulador já ligado.
)
adb wait-for-device

echo [2/5] Esperando o Android terminar de iniciar...
:esperar_boot
set "BOOT="
for /f "delims=" %%b in ('adb shell getprop sys.boot_completed 2^>nul') do set "BOOT=%%b"
if not "!BOOT!"=="1" (
  timeout /t 2 /nobreak >nul
  goto :esperar_boot
)
adb reverse tcp:8081 tcp:8081 >nul

rem 3. Trazer o app para a versão do código: dependências e, se preciso, recompilar.
rem    Mudança só de JavaScript chega pelo Metro; dependência nativa, app.json, plugin
rem    ou patch só chegam recompilando, e o estado-do-app.mjs detecta isso sozinho.
set "DEPENDENCIAS="
set "NATIVO="
for /f "delims=" %%e in ('node "%RAIZ%scripts\estado-do-app.mjs" verificar') do set "%%e=1"
set "INSTALADO="
for /f "delims=" %%p in ('adb shell pm list packages %PACOTE% 2^>nul') do set "INSTALADO=1"
if not defined INSTALADO set "NATIVO=1"
if /i "%~1"=="build" set "NATIVO=1"

if not defined DEPENDENCIAS if not defined NATIVO (
  echo [3/5] App em dia com o código.
  goto :metro
)

rem O Metro segura arquivos do node_modules e faz o pnpm install falhar com ENOENT.
set "METRO="
for /f "tokens=5" %%m in ('netstat -ano ^| findstr /r /c:":8081 .*LISTENING"') do set "METRO=%%m"
if defined METRO (
  echo [3/5] Parando o Metro para atualizar...
  taskkill /PID !METRO! /T /F >nul 2>&1
)

if defined DEPENDENCIAS (
  echo [3/5] Instalando as dependências novas...
  cd /d "%RAIZ%"
  call pnpm install --frozen-lockfile || (echo [x] pnpm install falhou. & goto :falhou)
)

if defined NATIVO (
  echo [3/5] Recompilando e instalando o app. Pode levar alguns minutos...
  cd /d "%RAIZ%apps\app"
  rem --no-bundler: só compila e instala; o Metro sobe logo abaixo, numa janela própria.
  call npx expo run:android --no-bundler || (echo [x] A compilação falhou. & goto :falhou)
  node "%RAIZ%scripts\estado-do-app.mjs" registrar || goto :falhou
)

:metro
rem 4. Metro, numa janela própria (se já não estiver rodando)
netstat -ano | findstr /r /c:":8081 .*LISTENING" >nul
if errorlevel 1 (
  echo [4/5] Subindo o Metro numa janela separada...
  start "Metro BookWorm" /d "%RAIZ%apps\app" cmd /k npx expo start --port 8081
) else (
  echo [4/5] Metro já está rodando.
)

:esperar_metro
curl -s http://localhost:8081/status 2>nul | findstr /c:"packager-status:running" >nul
if errorlevel 1 (
  timeout /t 2 /nobreak >nul
  goto :esperar_metro
)

rem 5. App
echo [5/5] Abrindo o BookWorm...
adb shell am force-stop %PACOTE%
adb shell am start -n %PACOTE%/.MainActivity >nul
echo.
echo Pronto. O app carrega o código pelo Metro: na janela "Metro BookWorm", tecle r para
echo recarregar depois de mudar o código. Fechar aquela janela desliga o Metro.
goto :fim

:falhou
echo.
pause
exit /b 1

:fim
endlocal
timeout /t 5 >nul
