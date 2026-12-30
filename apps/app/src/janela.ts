import type { PreferenciasLeitura } from '@bookworm/core';

// O arranjo das telas pela medida da janela, nunca pelo modelo do aparelho (RN-DV.15). As medidas
// de referência são as do Galaxy Z Fold 8 (1024 × 768 dp aberto, 480 × 768 dp fechado) e as do
// Fold 8 Ultra (864 × 960 dp aberto, 432 × 1008 dp fechado).

export type Janela = {
  largura: number;
  altura: number;
  /** O sistema informa uma dobra vertical no meio desta janela. */
  dobraVertical?: boolean;
  /** O sistema informa uma dobra horizontal no meio desta janela (o Flip). */
  dobraHorizontal?: boolean;
  /** O aparelho está meio dobrado. */
  meioDobrada?: boolean;
};
export type Lado = 'esquerda' | 'direita';

/** A partir daqui, com a janela deitada, valem as duas metades (a validar). */
export const LARGURA_DAS_METADES = 840;
/**
 * Em pé, só com a dobra no meio (RN-DV.17). O limite é menor que o da janela deitada porque o
 * Ultra tem uns 860 dp e o tamanho de exibição escolhido no aparelho mexe nisso (a validar).
 */
const LARGURA_COM_DOBRA = 800;
/** Até quanto a janela com dobra pode ser mais alta que larga: quase quadrada (a validar). */
const ALTURA_COM_DOBRA = 1.25;
/** A faixa no centro livre de texto e de toque; só o livro aberto mora nela (RN-DV.14). */
export const FAIXA_DA_DOBRA = 24;
/** A coluna do texto em uma página só, por cima da dobra (RN-DV.25, a validar). */
export const COLUNA_DE_UMA_PAGINA = 530;

export function duasMetades({ largura, altura, dobraVertical }: Janela): boolean {
  if (largura > altura && largura >= LARGURA_DAS_METADES) return true;
  return (
    dobraVertical === true && largura >= LARGURA_COM_DOBRA && altura <= largura * ALTURA_COM_DOBRA
  );
}

const emPe = ({ largura, altura }: Janela) => altura >= largura;

/** Mais larga que isto, a janela com a dobra deitada é um Fold girado, e não um Flip (a validar). */
const LARGURA_DA_CONCHA = 600;

/**
 * O dobrável que fecha como concha (Galaxy Z Flip, Razr), aberto ou meio dobrado: a dobra deitada
 * no meio de uma janela em pé e estreita. As metades são em cima e embaixo (RN-DV.19).
 */
export const ehConcha = (janela: Janela): boolean =>
  janela.dobraHorizontal === true && emPe(janela) && janela.largura < LARGURA_DA_CONCHA;

/** Meio dobrado, o texto fica na metade em pé e os botões na deitada (RN-DV.21). */
export const leitorDividido = (janela: Janela): boolean =>
  ehConcha(janela) && janela.meioDobrada === true;

/** A estante do Ultra: as duas metades em pé, com as tábuas quase até as bordas (RN-DV.18). */
export const estanteAlta = (janela: Janela): boolean => duasMetades(janela) && emPe(janela);

/** Quantas capas cabem na prateleira de cada metade da estante (RN-DV.14, RN-DV.18). */
export const capasPorMetade = (janela: Janela): 3 | 4 => (emPe(janela) ? 3 : 4);

/** Mais larga que isto para a altura que tem, a mesa do celular deixaria as laterais vazias. */
const PROPORCAO_COMPACTA = 0.6;

/**
 * Qual mesa desenhar: com o livro na dobra (aberto; a alta é a do Ultra em pé), a compacta (o 10:16 do passaporte fechado, a
 * meia tela e o aparelho aberto em pé), a do Flip (concha) ou a do celular.
 */
export function composicaoDaJanela(
  janela: Janela
): 'dobra' | 'dobraAlta' | 'compacta' | 'concha' | 'prancha' {
  if (ehConcha(janela)) return 'concha';
  if (duasMetades(janela)) return emPe(janela) ? 'dobraAlta' : 'dobra';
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
