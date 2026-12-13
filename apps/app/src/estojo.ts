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
  const fundo = atual?.viva ? atual.fundo : undefined;
  return { folha: viuGuia ? 'menu' : 'guia', ...selecao, viva: true, fundo };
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
