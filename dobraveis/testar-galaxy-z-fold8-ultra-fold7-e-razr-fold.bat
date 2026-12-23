@echo off
rem Galaxy Z Fold 8 Ultra, Galaxy Z Fold 7 e Motorola Razr Fold: abre como livro, tela interna quase quadrada (8").
rem Aberto: 864 x 864 dp. Fechado: 432 dp de largura.
rem Aparelho virtual: BookWorm_Fold11_API36 (Android 16). Dobrar e abrir: botões da barra lateral do emulador.
rem Uso: aceita os mesmos argumentos do testar-no-emulador.bat (nenhum, "aqui", "build").
setlocal
set "BOOKWORM_AVD=BookWorm_Fold11_API36"
call "%~dp0..\testar-no-emulador.bat" %*
