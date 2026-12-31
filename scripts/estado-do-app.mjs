// Diz aos scripts testar-no-emulador o que está desatualizado na máquina.
//
//   node scripts/estado-do-app.mjs verificar   imprime, uma por linha:
//       DEPENDENCIAS  o node_modules não bate com o pnpm-lock.yaml (falta pnpm install)
//       NATIVO        o app instalado foi compilado com outra versão das peças nativas
//   node scripts/estado-do-app.mjs registrar   anota que o app acabou de ser compilado
//
// "Peças nativas" são tudo o que só chega ao aparelho recompilando: as dependências
// (pnpm-lock.yaml), o app.json, os plugins de config, os patches e a parte Android dos
// módulos do projeto (apps/app/modules). Mudança só de
// JavaScript não entra aqui: o Metro entrega sozinho.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const ANDROID = join(RAIZ, "apps", "app", "android");
const REGISTRO = join(ANDROID, ".assinatura-nativa");

const ENTRADAS_NATIVAS = [
  "package.json",
  "pnpm-lock.yaml",
  "patches",
  "apps/app/package.json",
  "apps/app/app.json",
  "apps/app/plugins",
];

// De cada módulo do projeto, só o que é compilado: o src/ dele é JavaScript, e android/build é
// resultado da compilação.
const MODULOS = "apps/app/modules";
const PARTES_NATIVAS = ["expo-module.config.json", "android/build.gradle", "android/src"];

function entradasNativas() {
  const modulos = readdirSync(join(RAIZ, MODULOS)).sort();
  return [
    ...ENTRADAS_NATIVAS,
    ...modulos.flatMap((m) => PARTES_NATIVAS.map((parte) => `${MODULOS}/${m}/${parte}`)),
  ];
}

// Lê como texto sem \r, para o mesmo conteúdo dar a mesma assinatura no Windows e no macOS.
const lerTexto = (arquivo) => readFileSync(arquivo, "utf8").replace(/\r/g, "");

function arquivosDe(caminho) {
  if (!existsSync(caminho)) return [];
  if (!statSync(caminho).isDirectory()) return [caminho];
  return readdirSync(caminho)
    .sort()
    .flatMap((nome) => arquivosDe(join(caminho, nome)));
}

export function assinaturaNativa() {
  const hash = createHash("sha256");
  for (const entrada of entradasNativas()) {
    for (const arquivo of arquivosDe(join(RAIZ, entrada))) {
      hash.update(`${relative(RAIZ, arquivo).replace(/\\/g, "/")}\n`);
      hash.update(lerTexto(arquivo));
    }
  }
  return hash.digest("hex");
}

function dependenciasDesatualizadas() {
  // O pnpm guarda em node_modules/.pnpm/lock.yaml o lockfile que instalou por último.
  const instalado = join(RAIZ, "node_modules", ".pnpm", "lock.yaml");
  if (!existsSync(instalado)) return true;
  return lerTexto(instalado) !== lerTexto(join(RAIZ, "pnpm-lock.yaml"));
}

function nativoDesatualizado() {
  if (!existsSync(REGISTRO)) return true;
  return lerTexto(REGISTRO).trim() !== assinaturaNativa();
}

const comando = process.argv[2];
if (comando === "verificar") {
  if (dependenciasDesatualizadas()) console.log("DEPENDENCIAS");
  if (nativoDesatualizado()) console.log("NATIVO");
} else if (comando === "registrar") {
  if (!existsSync(ANDROID)) {
    console.error("[x] apps/app/android não existe: o app não foi compilado.");
    process.exit(1);
  }
  writeFileSync(REGISTRO, `${assinaturaNativa()}\n`);
} else {
  console.error("Uso: node scripts/estado-do-app.mjs verificar|registrar");
  process.exit(2);
}
