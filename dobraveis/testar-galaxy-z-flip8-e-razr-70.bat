@echo off
rem Galaxy Z Flip 8, Z Flip 7 FE, Motorola Razr 70 e Razr 70 Ultra: concha, abre num celular alto.
rem Aberto: 360 dp de largura. Fechado: o emulador só apaga a tela.
rem Aparelho virtual: BookWorm_Flip_API36 (Android 16). Abrir e meio dobrar: postura-do-flip.bat.
rem Uso: aceita os mesmos argumentos do testar-no-emulador.bat (nenhum, "aqui", "build").
setlocal
set "BOOKWORM_AVD=BookWorm_Flip_API36"
rem Assim que o aparelho iniciar, corrige a dobra que o emulador informa (ver postura-do-flip.bat).
start "Postura do Flip" /min cmd /c ""%~dp0postura-do-flip.bat" aberto"
call "%~dp0..\testar-no-emulador.bat" %*
