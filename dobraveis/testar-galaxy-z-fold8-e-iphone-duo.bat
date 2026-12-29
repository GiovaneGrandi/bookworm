@echo off
rem Galaxy Z Fold 8 e iPhone Duo: abre como livro, tela interna 4:3 larga (7,6").
rem Aberto: 1024 x 768 dp. Fechado: 480 dp de largura.
rem Aparelho virtual: BookWorm_Fold43_API36 (Android 16). Dobrar e abrir: botões da barra lateral do emulador.
rem Uso: aceita os mesmos argumentos do testar-no-emulador.bat (nenhum, "aqui", "build").
setlocal
set "BOOKWORM_AVD=BookWorm_Fold43_API36"
call "%~dp0..\testar-no-emulador.bat" %*
