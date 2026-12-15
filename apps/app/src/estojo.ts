import type { CorDeGrifo, Verbete } from '@bookworm/core';
import type { Locator } from 'react-native-readium';

/** Em que folha o estojo está aberto. O guia aparece só na primeira vez. */
export type FolhaDoEstojo = 'menu' | 'dicionario' | 'traducao' | 'nota' | 'guia';

export type EstojoAberto = {
  folha: FolhaDoEstojo;
  trecho: string;
  /** Chega um instante depois da seleção, no toque duplo. */
  locator?: Locator;
  /** O grifo já existente que a leitora tocou. */
  grifoId?: string;
  /** A seleção do Android ainda está na página, com as alças. */
  viva?: boolean;
  /** Onde o trecho acaba na tela (dp), para a página subir se o estojo fosse cobri-lo. */
  fundo?: number;
  /** O meio do trecho na largura da tela (dp): com duas páginas, o estojo pousa na oposta. */
  x?: number;
};

/**
 * O que a seleção da página faz com o estojo. Só o menu de um trecho ainda selecionado some com a
 * seleção: ao abrir uma folha, o app a solta, e o trecho continua valendo.
 */
export function aoSelecionar(
  atual: EstojoAberto | null,
  selecao: { trecho: string; locator: Locator } | null,
  viuGuia: boolean
): EstojoAberto | null {
  if (!selecao) return atual?.viva && atual.folha === 'menu' ? null : atual;
  if (atual && atual.folha !== 'menu') {
    return atual.locator ? atual : { ...atual, ...selecao };
  }
  const { fundo, x } = atual?.viva ? atual : {};
  return { folha: viuGuia ? 'menu' : 'guia', ...selecao, viva: true, fundo, x };
}

export const NOME_DO_MARCADOR: Record<CorDeGrifo, string> = {
  ambar: 'âmbar',
  oliva: 'oliva',
  tinta: 'azul',
  carmim: 'carmim',
};

/** O verbete numa nota: "casmurro (adjetivo): 1. calado; 2. teimoso". */
export function verbeteComoNota(verbetes: readonly Verbete[]): string {
  return verbetes
    .map(({ palavra, classe, sentidos }) => {
      const lista =
        sentidos.length === 1 ? sentidos[0] : sentidos.map((s, i) => `${i + 1}. ${s}`).join('; ');
      return `${palavra} (${classe}): ${lista}`;
    })
    .join('\n');
}

/** Soma à nota que já existe, em vez de passar por cima dela. */
export function juntarNota(nota: string | null, nova: string): string {
  return nota ? `${nota}\n${nova}` : nova;
}

/** "português", "português e italiano". */
export function emLista(nomes: readonly string[]): string {
  return nomes.length < 2
    ? (nomes[0] ?? '')
    : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
}

/** O vão entre o grifo tocado e o balão da nota: cabe a ponta do balão (a validar). */
export const VAO_DO_BALAO = 18;

/**
 * Onde o balão da nota pousa: acima do grifo, como um bilhete preso à linha; perto do alto da
 * tela, abaixo dele. Nota longa demais para os dois lados fica dentro da tela, entre `topo` e `base`.
 */
export function lugarDoBalao(b: { toque: number; altura: number; topo: number; base: number }): {
  top: number;
  acima: boolean;
} {
  const acima = b.toque - VAO_DO_BALAO - b.altura;
  if (acima >= b.topo) return { top: acima, acima: true };
  const abaixo = b.toque + VAO_DO_BALAO;
  if (abaixo + b.altura <= b.base) return { top: abaixo, acima: false };
  return { top: Math.max(b.topo, b.base - b.altura), acima: false };
}
