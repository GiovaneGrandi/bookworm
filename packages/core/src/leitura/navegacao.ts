import { ancoraDoHref, chaveDaAncora, type IndiceEpub, normalizarHref } from '../indice/epub';
import { posicaoEmCaracteres } from '../indice/posicao';
import { PAGINA_CANONICA_CARACTERES, paginaCanonica, totalDePaginas } from './pagina';

// Navegação dentro da obra (LEI-13): ir à página, sumário com páginas, trecho de um achado da
// busca no texto e a consulta, que é saltar sem mover o marcador de leitura (RN-02.9a).

type IndicePosicional = Pick<IndiceEpub, 'recursos' | 'total'>;

/** Um lugar do livro como o leitor o entende: o arquivo do capítulo e a fração dentro dele. */
export interface Lugar {
  href: string;
  progression: number;
}

/** Onde começa uma página canônica (RN-02.12); null se ela não existe no livro. */
export function lugarDaPagina(indice: IndicePosicional, pagina: number): Lugar | null {
  if (indice.total <= 0 || pagina < 1 || pagina > totalDePaginas(indice.total)) return null;
  return lugarDaPosicao(indice, (Math.floor(pagina) - 1) * PAGINA_CANONICA_CARACTERES);
}

/**
 * Quanto dentro da página o "ir à página" mira (a validar). O leitor abre a tela que contém o
 * ponto pedido, e a tela que contém o começo exato da página costuma começar no fim da anterior:
 * pedia-se a p. 200 e a âncora dizia 199. Três quartos dentro, a tela aberta começa na página.
 */
export const DENTRO_DA_PAGINA = 0.75;

/** O ponto em que "ir à página" abre: o começo do livro na p. 1; nas outras, dentro dela. */
export function alvoDaPagina(indice: IndicePosicional, pagina: number): Lugar | null {
  if (!lugarDaPagina(indice, pagina)) return null;
  if (pagina <= 1) return lugarDaPagina(indice, 1);
  const inicio = (Math.floor(pagina) - 1) * PAGINA_CANONICA_CARACTERES;
  const fim = Math.min(inicio + PAGINA_CANONICA_CARACTERES, indice.total) - 1;
  return lugarDaPosicao(
    indice,
    Math.min(inicio + Math.floor(DENTRO_DA_PAGINA * PAGINA_CANONICA_CARACTERES), fim)
  );
}

function lugarDaPosicao(indice: IndicePosicional, posicao: number): Lugar | null {
  const recurso = indice.recursos.find(
    (r) =>
      r.incluido && r.caracteres > 0 && posicao >= r.inicio && posicao < r.inicio + r.caracteres
  );
  if (!recurso) return null;
  return { href: recurso.href, progression: (posicao - recurso.inicio) / recurso.caracteres };
}

/**
 * A página canônica de um lugar. Sem a fração dentro do capítulo não há como saber a página, e
 * é melhor não mostrar nenhuma do que a do começo do capítulo.
 */
export function paginaDoLugar(
  indice: IndicePosicional,
  href: string,
  progression: number | undefined
): number | null {
  if (progression === undefined) return null;
  const posicao = posicaoEmCaracteres(indice, href, progression);
  return posicao === null ? null : paginaCanonica(posicao);
}

/** O número que a leitora digitou em "Ir à página", se for uma página do livro. */
export function lerPaginaDigitada(texto: string, total: number): number | null {
  const numero = texto.match(/\d+/)?.[0];
  if (!numero) return null;
  const pagina = Number.parseInt(numero, 10);
  return pagina >= 1 && pagina <= total ? pagina : null;
}

/** Uma entrada do sumário do EPUB, como o leitor a entrega: uma árvore. */
export interface EntradaDoSumario {
  href: string;
  title?: string;
  children?: EntradaDoSumario[];
}

export interface ItemDoSumario {
  titulo: string;
  href: string;
  /** 0 para capítulo; 1, 2… para as subdivisões. */
  nivel: number;
  pagina: number | null;
  /** Posição em caracteres do começo da entrada; null fora do conteúdo principal. */
  posicao: number | null;
}

/** A árvore do sumário em lista, na ordem do livro, cada entrada com a profundidade dela. */
export function achatarSumario(
  entradas: readonly EntradaDoSumario[]
): { e: EntradaDoSumario; nivel: number }[] {
  const achatadas: { e: EntradaDoSumario; nivel: number }[] = [];
  const achatar = (lista: readonly EntradaDoSumario[], nivel: number) => {
    for (const e of lista) {
      achatadas.push({ e, nivel });
      achatar(e.children ?? [], nivel + 1);
    }
  };
  achatar(entradas, 0);
  return achatadas;
}

/**
 * O sumário achatado, na ordem do livro, cada entrada com a página em que começa. O índice de
 * caracteres não desce abaixo do arquivo; uma entrada que aponta para o meio dele
 * (`livro.xhtml#cap2`) usa a posição da âncora, medida à parte (`ancorasDoEpub`). Sem a medida,
 * se várias entradas dividem o arquivo, as do meio ficam sem página, em vez de herdar a do começo
 * (`Q-02.11`). O leitor ainda abre nelas, pela âncora.
 */
export function sumarioComPaginas(
  entradas: readonly EntradaDoSumario[],
  indice: IndicePosicional,
  ancoras: Readonly<Record<string, number>> = {}
): ItemDoSumario[] {
  const achatadas = achatarSumario(entradas);
  const porArquivo = new Map<string, number>();
  for (const { e } of achatadas) {
    const arquivo = normalizarHref(e.href);
    porArquivo.set(arquivo, (porArquivo.get(arquivo) ?? 0) + 1);
  }
  return achatadas.map(({ e, nivel }) => {
    const ancora = ancoraDoHref(e.href);
    const dentro = ancora ? ancoras[chaveDaAncora(ancora)] : undefined;
    const inicio = posicaoEmCaracteres(indice, e.href, 0);
    const noMeio = e.href.includes('#') && (porArquivo.get(normalizarHref(e.href)) ?? 0) > 1;
    const posicao =
      dentro !== undefined && inicio !== null ? inicio + dentro : noMeio ? null : inicio;
    return {
      titulo: e.title?.trim() || 'Sem título',
      href: e.href,
      nivel,
      pagina: posicao === null ? null : paginaCanonica(posicao),
      posicao,
    };
  });
}

/** Em que entrada do sumário a leitora está: a última que começa antes dela; -1 se nenhuma. */
export function capituloAtual(itens: readonly ItemDoSumario[], posicao: number | null): number {
  if (posicao === null) return -1;
  let atual = -1;
  itens.forEach((item, i) => {
    if (item.posicao !== null && item.posicao <= posicao) atual = i;
  });
  return atual;
}

/** Quanto contexto, de cada lado, um achado da busca mostra na lista (a validar). */
export const CONTEXTO_DO_ACHADO = 40;

/**
 * O achado da busca para a lista, como na busca de conversas: um pouco de texto antes e depois,
 * cortado em palavra inteira, com reticências onde cortou.
 */
export function trechoDoAchado(
  achado: { before?: string; highlight?: string; after?: string },
  limite = CONTEXTO_DO_ACHADO
): { antes: string; achado: string; depois: string } {
  const juntar = (s: string | undefined) => (s ?? '').replace(/\s+/g, ' ');
  let antes = juntar(achado.before);
  let depois = juntar(achado.after);
  if (antes.length > limite) {
    const corte = antes.slice(-limite);
    const espaco = corte.indexOf(' ');
    antes = `…${espaco >= 0 ? corte.slice(espaco + 1) : corte}`;
  }
  if (depois.length > limite) {
    const corte = depois.slice(0, limite);
    const espaco = corte.lastIndexOf(' ');
    depois = `${(espaco > 0 ? corte.slice(0, espaco) : corte).trimEnd()}…`;
  }
  return { antes, achado: juntar(achado.highlight), depois };
}

/**
 * Quantas mudanças de página, depois de um salto, valem como "continuou lendo dali" (a validar).
 * Antes disso o salto é consulta: o marcador de leitura (RN-02.9) fica onde ela lia.
 */
export const VIRADAS_PARA_CONTINUAR = 2;

/** Uma consulta em curso: onde ela lia antes do primeiro salto, e quanto andou desde o último. */
export type Consulta<L> = { marcador: L; viradas: number } | null;

/** Um salto (busca, sumário, página, grifo). Saltos seguidos guardam o marcador do primeiro. */
export function saltar<L>(consulta: Consulta<L>, ondeLia: L): Consulta<L> {
  return { marcador: consulta ? consulta.marcador : ondeLia, viradas: 0 };
}

/** Onde ela está lendo: numa consulta, o marcador; fora dela, onde a página está (RN-02.9a). */
export function ondeEstaLendo<L>(consulta: Consulta<L>, posicao: L): L {
  return consulta ? consulta.marcador : posicao;
}

/**
 * A leitora mudou de página por conta própria (virou, rolou). Fora de consulta é leitura comum;
 * numa consulta, depois de `VIRADAS_PARA_CONTINUAR`, ela continuou lendo dali e a consulta acaba.
 */
export function aoMoverNaConsulta<L>(consulta: Consulta<L>): {
  consulta: Consulta<L>;
  continuou: boolean;
} {
  if (!consulta) return { consulta: null, continuou: false };
  const viradas = consulta.viradas + 1;
  if (viradas >= VIRADAS_PARA_CONTINUAR) return { consulta: null, continuou: true };
  return { consulta: { ...consulta, viradas }, continuou: false };
}
