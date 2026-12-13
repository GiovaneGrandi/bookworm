import type { Lugar } from '@bookworm/core';
import type { Locator } from 'react-native-readium';

// A ficha do livro no leitor (LEI-13, RN-02.9a): a lupa do cabeçalho abre Buscar, Sumário e
// Grifos. Daqui saem os textos e as pequenas regras da ficha; o que é do domínio está no core.

export type AbaDoIndice = 'buscar' | 'sumario' | 'grifos';

export const ABAS_DO_INDICE: readonly { id: AbaDoIndice; rotulo: string }[] = [
  { id: 'buscar', rotulo: 'Buscar' },
  { id: 'sumario', rotulo: 'Sumário' },
  { id: 'grifos', rotulo: 'Grifos' },
];

/** A busca só começa com duas letras: com uma, quase toda página teria um achado. */
export const MINIMO_DA_BUSCA = 2;

/** Na busca, "Ressaca" acha "ressaca", e "e" acha "é": quem procura lembra a palavra, não a grafia. */
export const OPCOES_DA_BUSCA = { caseSensitive: false, diacriticSensitive: false } as const;

export function buscaValida(termo: string): boolean {
  return termo.trim().length >= MINIMO_DA_BUSCA;
}

/** A linha acima dos achados: quantos, ou por que não há nenhum. */
export function contagemDaBusca(b: {
  termo: string;
  achados: number;
  temMais: boolean;
  buscando: boolean;
}): string {
  if (!buscaValida(b.termo)) return 'Digite ao menos duas letras';
  if (b.buscando) return 'Procurando no livro…';
  if (b.achados === 0) return 'Nada encontrado';
  if (b.achados === 1 && !b.temMais) return '1 ocorrência';
  return b.temMais
    ? `${b.achados} ocorrências até aqui, e o livro continua`
    : `${b.achados} ocorrências, na ordem do livro`;
}

/** "3 de 5" no passador; com mais achados por carregar, "3 de 20+". */
export function posicaoNoPassador(indice: number, total: number, temMais: boolean): string {
  return `${indice + 1} de ${total}${temMais ? '+' : ''}`;
}

/** Onde fica um achado ou um grifo: o capítulo e a página, o que se souber dos dois. */
export function ondeFica(capitulo: string | undefined, pagina: number | null): string {
  const titulo = capitulo?.trim();
  const p = pagina === null ? '' : `p. ${pagina}`;
  if (titulo && p) return `${titulo} · ${p}`;
  return titulo || p || 'Neste livro';
}

/** A tira que aparece depois de um salto: de onde ela saiu. */
export function rotuloDaVolta(pagina: number | null): string {
  return pagina === null ? 'Você lia em outro ponto' : `Você lia na p. ${pagina}`;
}

/** Um lugar do índice de caracteres, no formato que o leitor abre. */
export function locatorDoLugar(lugar: Lugar): Locator {
  return {
    href: lugar.href,
    type: 'application/xhtml+xml',
    locations: { progression: lugar.progression },
  };
}
