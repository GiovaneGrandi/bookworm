@echo off
rem Redimensionável: alterna celular, dobrável, tablet e desktop sem reiniciar.
rem Troca de formato pelo botão de modo de exibição na barra lateral do emulador.
rem Aparelho virtual: BookWorm_Resizable_API36 (Android 16). Dobrar e abrir: botões da barra lateral do emulador.
rem Uso: aceita os mesmos argumentos do testar-no-emulador.bat (nenhum, "aqui", "build").
setlocal
set "BOOKWORM_AVD=BookWorm_Resizable_API36"
call "%~dp0..\testar-no-emulador.bat" %*
