import type { PreferenciasLeitura } from '@bookworm/core';

// O arranjo das telas pela medida da janela, nunca pelo modelo do aparelho (RN-DV.15). As medidas
// de referência são as do Galaxy Z Fold 8: 1024 × 768 dp aberto e 480 × 768 dp fechado.

export type Janela = { largura: number; altura: number };
export type Lado = 'esquerda' | 'direita';

/** A partir daqui, com a janela deitada, valem as duas metades (a validar). */
export const LARGURA_DAS_METADES = 840;
/** A faixa no centro livre de texto e de toque; só o livro aberto mora nela (RN-DV.14). */
export const FAIXA_DA_DOBRA = 24;
/** A coluna do texto em uma página só, por cima da dobra (RN-DV.25, a validar). */
export const COLUNA_DE_UMA_PAGINA = 530;

export function duasMetades({ largura, altura }: Janela): boolean {
  return largura >= LARGURA_DAS_METADES && largura > altura;
}

/** Mais larga que isto para a altura que tem, a mesa do celular deixaria as laterais vazias. */
const PROPORCAO_COMPACTA = 0.6;

/**
 * Qual mesa desenhar: com o livro na dobra (aberto), a compacta (o 10:16 do passaporte fechado, a
 * meia tela e o aparelho aberto em pé) ou a do celular.
 */
export function composicaoDaJanela(janela: Janela): 'dobra' | 'compacta' | 'prancha' {
  if (duasMetades(janela)) return 'dobra';
  return janela.largura / janela.altura >= PROPORCAO_COMPACTA ? 'compacta' : 'prancha';
}

/**
 * O leitor: uma folha (fechado), duas páginas ou uma coluna centrada. Rolando não há páginas a pôr
 * lado a lado. O PDF usa a tela toda, porque o navegador dele não mostra duas páginas juntas.
 */
export type ArranjoDoLeitor = 'folha' | 'duas_paginas' | 'uma_pagina' | 'folha_larga';

export function arranjoDoLeitor(
  janela: Janela,
  p: Pick<PreferenciasLeitura, 'paginasAbertas' | 'rolagem'>,
  epub: boolean
): ArranjoDoLeitor {
  if (!duasMetades(janela)) return 'folha';
  if (!epub) return 'folha_larga';
  return p.paginasAbertas === 'duas' && !p.rolagem ? 'duas_paginas' : 'uma_pagina';
}

/** A página oposta à da palavra, para o que se abre sobre ela não cobri-la (RN-DV.14). */
export function ladoOposto(x: number | undefined, largura: number): Lado {
  return x !== undefined && x >= largura / 2 ? 'esquerda' : 'direita';
}
