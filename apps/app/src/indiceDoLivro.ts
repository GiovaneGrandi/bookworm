import type { EntradaDoSumario, Lugar } from '@bookworm/core';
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

/**
 * A linha acima dos achados: só quantas ocorrências. Enquanto procura, o número sobe; antes do
 * primeiro achado, "Procurando…". Vazia enquanto o termo é curto demais para procurar.
 */
export function contagemDaBusca(b: { termo: string; achados: number; buscando: boolean }): string {
  if (!buscaValida(b.termo)) return '';
  if (b.buscando && b.achados === 0) return 'Procurando…';
  return b.achados === 1 ? '1 ocorrência' : `${b.achados} ocorrências`;
}

/** "3 de 5" no passador. */
export function posicaoNoPassador(indice: number, total: number): string {
  return `${indice + 1} de ${total}`;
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

/** As entradas do sumário que apontam para dentro de um arquivo, para medir as âncoras (Q-02.11). */
export function hrefsComAncora(entradas: readonly EntradaDoSumario[]): string[] {
  const vistos = new Set<string>();
  const percorrer = (lista: readonly EntradaDoSumario[]) => {
    for (const e of lista) {
      if (e.href.includes('#')) vistos.add(e.href);
      percorrer(e.children ?? []);
    }
  };
  percorrer(entradas);
  return [...vistos];
}
