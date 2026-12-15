@echo off
rem Galaxy Z Flip 8, Z Flip 7 FE, Motorola Razr 70 e Razr 70 Ultra: concha, abre num celular alto.
rem Aberto: 360 dp de largura. Fechado: o emulador só apaga a tela.
rem Aparelho virtual: BookWorm_Flip_API36 (Android 16). Dobrar e abrir: botões da barra lateral do emulador.
rem Uso: aceita os mesmos argumentos do testar-no-emulador.bat (nenhum, "aqui", "build").
setlocal
set "BOOKWORM_AVD=BookWorm_Flip_API36"
call "%~dp0..\testar-no-emulador.bat" %*
