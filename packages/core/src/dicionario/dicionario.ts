import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';

/**
 * O dicionário embarcado (RN-02.20): um arquivo só, feito de blocos comprimidos em ordem
 * alfabética, com um índice da primeira palavra de cada bloco na frente. Uma consulta lê o índice
 * uma vez e descomprime um bloco, então o app nunca abre o dicionário inteiro.
 *
 * Quem gera o arquivo é `ferramentas/gerar-dicionario.mjs`, a partir do Wikcionário.
 */
export type EntradaDoDicionario = { palavra: string; idioma: string } & (
  | { classe: string; sentidos: string[] }
  /** Uma flexão: só aponta para o verbete de origem. */
  | { formaDe: string }
);

export type Verbete = { palavra: string; idioma: string; classe: string; sentidos: string[] };

type Bloco = [primeira: string, inicio: number, tamanho: number];
export type Dicionario = { ler: (inicio: number, tamanho: number) => Uint8Array; blocos: Bloco[] };

const LINHAS_POR_BLOCO = 300;
const CABECALHO = 4;
const CAMPO = '\t';
const SENTIDO = '\u001f';
const FORMA = '>';

/** A chave da ordem: minúsculas sem acento, para "titulo" achar "título". */
const chave = (palavra: string) =>
  palavra.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘`]/g, "'");

const limpo = (texto: string) => texto.replaceAll(SENTIDO, ' ').replace(/\s+/g, ' ').trim();

export function montarDicionario(entradas: readonly EntradaDoDicionario[]): Uint8Array {
  const linhas = entradas
    .map((e) => ({
      chave: chave(e.palavra),
      texto: [
        limpo(e.palavra),
        e.idioma,
        'formaDe' in e ? FORMA + limpo(e.formaDe) : limpo(e.classe),
        'formaDe' in e ? '' : e.sentidos.map(limpo).join(SENTIDO),
      ].join(CAMPO),
    }))
    .sort((a, b) => (a.chave < b.chave ? -1 : a.chave > b.chave ? 1 : 0));

  const blocos: Bloco[] = [];
  const partes: Uint8Array[] = [];
  let inicio = 0;
  for (let i = 0; i < linhas.length; ) {
    let fim = Math.min(i + LINHAS_POR_BLOCO, linhas.length);
    // As linhas de uma mesma palavra nunca se dividem entre dois blocos.
    while (fim < linhas.length && linhas[fim]?.chave === linhas[fim - 1]?.chave) fim++;
    const parte = deflateSync(
      strToU8(
        linhas
          .slice(i, fim)
          .map((l) => l.texto)
          .join('\n')
      ),
      { level: 9 }
    );
    blocos.push([linhas[i]?.chave ?? '', inicio, parte.length]);
    partes.push(parte);
    inicio += parte.length;
    i = fim;
  }

  const indice = deflateSync(strToU8(JSON.stringify(blocos)), { level: 9 });
  const bytes = new Uint8Array(CABECALHO + indice.length + inicio);
  new DataView(bytes.buffer).setUint32(0, indice.length);
  bytes.set(indice, CABECALHO);
  let onde = CABECALHO + indice.length;
  for (const parte of partes) {
    bytes.set(parte, onde);
    onde += parte.length;
  }
  return bytes;
}

/** Lê só o índice. `ler` devolve um trecho do arquivo: quem abre o arquivo é o app (RN-ST.7). */
export function abrirDicionario(ler: Dicionario['ler']): Dicionario {
  const c = ler(0, CABECALHO);
  const tamanho = new DataView(c.buffer, c.byteOffset, c.byteLength).getUint32(0);
  const blocos: Bloco[] = JSON.parse(strFromU8(inflateSync(ler(CABECALHO, tamanho))));
  const base = CABECALHO + tamanho;
  return { ler, blocos: blocos.map(([p, inicio, t]) => [p, base + inicio, t]) };
}

const PRONOME =
  /-(?:me|te|se|lhes?|nos|vos|[ln]?[oa]s?|m[oa]s?|t[oa]s?|lh['’]?[oa]s?)(?:-(?:me|te|se|lhes?|nos|vos|[lo]?[oa]s?))?$/;

/**
 * As grafias sob as quais procurar, da mais fiel à mais adaptada: a do livro, sem o pronome, e as
 * da ortografia antiga dos livros em domínio público ("mettido", "pharmacia", "dizel-o").
 */
export function grafiasPossiveis(selecao: string, idioma = 'pt'): string[] {
  const palavra = selecao.toLowerCase().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
  if (!palavra) return [];
  if (idioma === 'en') return [...new Set([palavra, ...raizesEmIngles(palavra)])];
  const semPronome = palavra.replace(PRONOME, '');
  const bases = [palavra, semPronome];
  if (semPronome !== palavra) {
    // "dizê-lo" e "dizel-o" são "dizer"; "amá-lo", "amar".
    bases.push(`${semPronome}r`, semPronome.replace(/l$/, 'r'));
  }
  const modernas = bases.map((b) =>
    b
      .replace(/ph/g, 'f')
      .replace(/([rt])h/g, '$1')
      .replace(/ch(?=[rl])/g, 'c')
      .replace(/y/g, 'i')
      .replace(/z$/, 's')
      .replace(/([bcdfglmnpt])\1/g, '$1')
  );
  return [...new Set([...bases, ...modernas])].filter(Boolean);
}

/** O Wikcionário em português traz poucas flexões do inglês: as regulares saem daqui. */
function raizesEmIngles(palavra: string): string[] {
  const p = palavra.replace(/['’]s?$/, '');
  const raizes = [p];
  if (/ie[sd]$/.test(p)) raizes.push(p.replace(/ie[sd]$/, 'y'));
  if (/s$/.test(p)) raizes.push(p.slice(0, -1), p.replace(/es$/, ''));
  const radical = p.match(/^(.{2,})(?:ed|ing)$/)?.[1];
  if (radical) raizes.push(radical, `${radical}e`, radical.replace(/([b-z])\1$/, '$1'));
  return raizes;
}

type Linha = { palavra: string; idioma: string; terceiro: string; sentidos: string };

/** Quantos blocos já abertos ficam guardados por dicionário: um toque duplo volta aos mesmos. */
const BLOCOS_GUARDADOS = 8;
const abertos = new WeakMap<Dicionario, Map<number, { chave: string; linha: Linha }[]>>();

/** As linhas do bloco `i`, inflado e partido uma vez só, com a chave de cada uma já calculada. */
function linhasDoBloco(dic: Dicionario, i: number, bloco: Bloco) {
  let cache = abertos.get(dic);
  if (!cache) {
    cache = new Map();
    abertos.set(dic, cache);
  }
  const guardado = cache.get(i);
  if (guardado) {
    cache.delete(i); // o mais recente vai para o fim
    cache.set(i, guardado);
    return guardado;
  }
  const linhas = strFromU8(inflateSync(dic.ler(bloco[1], bloco[2])))
    .split('\n')
    .map((l) => {
      const [palavra = '', idioma = '', terceiro = '', sentidos = ''] = l.split(CAMPO);
      return { chave: chave(palavra), linha: { palavra, idioma, terceiro, sentidos } };
    });
  cache.set(i, linhas);
  if (cache.size > BLOCOS_GUARDADOS) {
    const velho = cache.keys().next().value;
    if (velho !== undefined) cache.delete(velho);
  }
  return linhas;
}

function linhasDe(dic: Dicionario, procurada: string): Linha[] {
  let a = 0;
  let b = dic.blocos.length - 1;
  while (a < b) {
    const meio = Math.ceil((a + b) / 2);
    if ((dic.blocos[meio]?.[0] ?? '') <= procurada) a = meio;
    else b = meio - 1;
  }
  const bloco = dic.blocos[a];
  if (!bloco) return [];
  return linhasDoBloco(dic, a, bloco)
    .filter((l) => l.chave === procurada)
    .map((l) => l.linha);
}

/**
 * Com acento igual ao procurado, se houver; senão, qualquer um. Quando o igual é só uma flexão,
 * os verbetes com outro acento vêm junto: no livro antigo, "titulo" é "título", não "eu titulo".
 */
function maisFieis(linhas: Linha[], palavra: string): Linha[] {
  const iguais = linhas.filter((l) => l.palavra.toLowerCase() === palavra);
  if (iguais.length === 0) return linhas;
  if (iguais.some((l) => !l.terceiro.startsWith(FORMA))) return iguais;
  return [...linhas.filter((l) => !l.terceiro.startsWith(FORMA)), ...iguais];
}

const comoVerbete = (l: Linha): Verbete => ({
  palavra: l.palavra,
  idioma: l.idioma,
  classe: l.terceiro,
  sentidos: l.sentidos.split(SENTIDO),
});

/**
 * Os verbetes da palavra, no idioma do livro se houver, ou nos outros. Uma flexão traz o verbete
 * de origem, depois dos da própria palavra.
 */
export function procurarVerbetes(dic: Dicionario, selecao: string, idioma: string): Verbete[] {
  for (const grafia of grafiasPossiveis(selecao, idioma)) {
    const todas = linhasDe(dic, chave(grafia));
    const doLivro = todas.filter((l) => l.idioma === idioma);
    const emPortugues = todas.filter((l) => l.idioma === 'pt');
    const escolhidas = maisFieis(
      doLivro.length > 0 ? doLivro : emPortugues.length > 0 ? emPortugues : todas,
      grafia
    );
    const proprios = escolhidas.filter((l) => !l.terceiro.startsWith(FORMA)).map(comoVerbete);
    const origens = [
      ...new Set(
        escolhidas
          .filter((l) => l.terceiro.startsWith(FORMA))
          .map((l) => `${l.idioma}${CAMPO}${l.terceiro.slice(FORMA.length)}`)
      ),
    ].flatMap((o) => {
      const [lingua = '', origem = ''] = o.split(CAMPO);
      return maisFieis(
        linhasDe(dic, chave(origem)).filter(
          (l) => l.idioma === lingua && !l.terceiro.startsWith(FORMA)
        ),
        origem.toLowerCase()
      ).map(comoVerbete);
    });
    const achados = [...proprios, ...origens.filter((o) => !proprios.some((p) => igual(p, o)))];
    if (achados.length > 0) return achados;
  }
  return [];
}

const igual = (a: Verbete, b: Verbete) =>
  a.palavra === b.palavra && a.classe === b.classe && a.idioma === b.idioma;
