// Gera o dicionário embarcado (RN-02.20) a partir do Wikcionário em português.
//
//   1. Baixe https://kaikki.org/dictionary/downloads/pt/pt-extract.jsonl.gz (~37 MB)
//   2. node ferramentas/gerar-dicionario.mjs caminho/pt-extract.jsonl.gz
//
// Conteúdo do Wikcionário, licença CC BY-SA 4.0: o crédito aparece na ficha do dicionário, e o
// arquivo gerado segue a mesma licença (ver apps/app/assets/dicionario/LICENCA.md).
import { createReadStream, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { createGunzip } from 'node:zlib';
import { montarDicionario } from '../packages/core/src/dicionario/dicionario.ts';

const origem = process.argv[2];
if (!origem) throw new Error('Uso: node ferramentas/gerar-dicionario.mjs pt-extract.jsonl.gz');
const destino = new URL('../apps/app/assets/dicionario/wikcionario.dic', import.meta.url);

const IDIOMAS = new Set(['pt', 'en', 'es', 'fr', 'it', 'de', 'la']);
const MAX_SENTIDOS = 6;
const MAX_LETRAS = 260;
const GENERO = { masculine: 'masculino', feminine: 'feminino' };
const PALAVRA = /^[\p{L}][\p{L}\p{M}'’-]*$/u;

const entradas = [];
const formas = new Map();
const linhas = createInterface({ input: createReadStream(origem).pipe(createGunzip()) });
for await (const linha of linhas) {
  const d = JSON.parse(linha);
  if (!IDIOMAS.has(d.lang_code) || !PALAVRA.test(d.word ?? '')) continue;
  const sentidos = [];
  for (const s of d.senses ?? []) {
    const de = s.form_of?.[0]?.word;
    if (de && de !== d.word && PALAVRA.test(de)) {
      formas.set(`${d.word}\t${d.lang_code}\t${de}`, [d.word, d.lang_code, de, s.glosses?.[0]]);
      continue;
    }
    const texto = s.glosses?.at(-1)?.trim();
    if (!texto || sentidos.includes(texto)) continue;
    const marca = s.raw_tags?.length ? `(${s.raw_tags.join(', ')}) ` : '';
    const cheio = marca + texto;
    sentidos.push(
      cheio.length > MAX_LETRAS ? `${cheio.slice(0, MAX_LETRAS).replace(/\s+\S*$/, '')}…` : cheio
    );
  }
  if (sentidos.length === 0) continue;
  const generos = (d.tags ?? []).map((t) => GENERO[t]).filter(Boolean);
  const nome = (d.pos_title ?? '').replace(/[\d,.]+$/, '').trim().toLowerCase();
  entradas.push({
    palavra: d.word,
    idioma: d.lang_code,
    classe: nome === 'substantivo' && generos.length === 1 ? `${nome} ${generos[0]}` : nome,
    sentidos: sentidos.slice(0, MAX_SENTIDOS),
  });
}

// Uma flexão cujo verbete de origem não existe vira verbete dela mesma, com a explicação que há.
const tem = new Set(entradas.map((e) => `${e.palavra}\t${e.idioma}`));
let soltas = 0;
for (const [palavra, idioma, formaDe, texto] of formas.values()) {
  if (tem.has(`${formaDe}\t${idioma}`)) entradas.push({ palavra, idioma, formaDe });
  else if (texto) {
    entradas.push({ palavra, idioma, classe: 'forma', sentidos: [texto] });
    soltas++;
  }
}

const bytes = montarDicionario(entradas);
writeFileSync(destino, bytes);
console.log(
  `${tem.size} verbetes, ${formas.size} flexões (${soltas} sem origem), ${(bytes.length / 1e6).toFixed(1)} MB`
);
