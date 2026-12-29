#!/usr/bin/env bash
# Abre o BookWorm no emulador: liga o AVD, espera o Android, sobe o Metro e abre o app.
# Uso:  ./testar-no-emulador.sh          abre o app na versão do código: instala as dependências
#                                        e recompila sozinho quando a parte nativa mudou
#       ./testar-no-emulador.sh build    força a recompilação (para mudança nativa que a
#                                        verificação não vê, como em apps/app/android)
# É o par do testar-no-emulador.bat, para macOS (e Linux).
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")" && pwd)"
AVD="BookWorm_API34"
PACOTE="com.bookworm.app"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"

command -v adb >/dev/null || { echo "[x] adb não encontrado em $ANDROID_HOME."; exit 1; }

# 1. Emulador. -no-snapshot: boot a frio, e o que for instalado ou gravado fica.
if [ "$(adb get-state 2>/dev/null || true)" = "device" ]; then
  echo "[1/5] Emulador já ligado."
else
  echo "[1/5] Ligando o emulador $AVD..."
  nohup emulator -avd "$AVD" -no-boot-anim -no-snapshot >/dev/null 2>&1 &
fi
adb wait-for-device

echo "[2/5] Esperando o Android terminar de iniciar..."
until [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ]; do sleep 2; done
adb reverse tcp:8081 tcp:8081 >/dev/null

# 3. Trazer o app para a versão do código: dependências e, se preciso, recompilar.
#    Mudança só de JavaScript chega pelo Metro; dependência nativa, app.json, plugin
#    ou patch só chegam recompilando, e o estado-do-app.mjs detecta isso sozinho.
ESTADO="$(node "$RAIZ/scripts/estado-do-app.mjs" verificar)"
DEPENDENCIAS=""; NATIVO=""
grep -q DEPENDENCIAS <<<"$ESTADO" && DEPENDENCIAS=1
grep -q NATIVO <<<"$ESTADO" && NATIVO=1
adb shell pm list packages "$PACOTE" | grep -q "$PACOTE" || NATIVO=1
[ "${1:-}" = "build" ] && NATIVO=1

if [ -z "$DEPENDENCIAS$NATIVO" ]; then
  echo "[3/5] App em dia com o código."
else
  # O Metro segura arquivos do node_modules no meio da troca; melhor parar antes.
  METRO="$(lsof -ti tcp:8081 -sTCP:LISTEN 2>/dev/null || true)"
  if [ -n "$METRO" ]; then
    echo "[3/5] Parando o Metro para atualizar..."
    kill $METRO 2>/dev/null || true
  fi
  if [ -n "$DEPENDENCIAS" ]; then
    echo "[3/5] Instalando as dependências novas..."
    (cd "$RAIZ" && pnpm install --frozen-lockfile)
  fi
  if [ -n "$NATIVO" ]; then
    echo "[3/5] Recompilando e instalando o app. Pode levar alguns minutos..."
    # --no-bundler: só compila e instala; o Metro sobe logo abaixo, neste terminal.
    (cd "$RAIZ/apps/app" && npx expo run:android --no-bundler)
    node "$RAIZ/scripts/estado-do-app.mjs" registrar
  fi
fi

cd "$RAIZ/apps/app"

# 4 e 5. Abre o app assim que o Metro responder; o Metro fica neste terminal (r recarrega).
(
  until curl -s http://localhost:8081/status 2>/dev/null | grep -q "packager-status:running"; do
    sleep 2
  done
  echo "[5/5] Abrindo o BookWorm..."
  adb shell am force-stop "$PACOTE"
  adb shell am start -n "$PACOTE/.MainActivity" >/dev/null
) &

if curl -s http://localhost:8081/status 2>/dev/null | grep -q "packager-status:running"; then
  echo "[4/5] Metro já está rodando."
  wait
else
  echo "[4/5] Subindo o Metro. Tecle r aqui para recarregar o app; Ctrl+C desliga."
  exec npx expo start --port 8081
fi
