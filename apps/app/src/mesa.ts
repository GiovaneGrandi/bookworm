import type { Formato } from '@bookworm/core';
import { paginaCanonica, tituloCurto, totalDePaginas } from '@bookworm/core';

// Os textos dos objetos da mesa. Cada objeto mostra o estado da função (RN-DV.3), e o leitor de
// tela anuncia a etiqueta datilografada seguida desse estado (RN-DV.10, RN-DS.12).

type Textos = { etiqueta: string; rotulo: string };

type LivroNaMesa = {
  titulo: string;
  formato: Formato;
  progresso: number;
  locator: string | null;
};

const pct = (progresso: number) => Math.round(progresso * 100);
const umaLinha = (titulo: string) => titulo.replace(/\s+/g, ' ').trim();

function posicaoDoPdf(locator: string | null): number | null {
  if (!locator) return null;
  try {
    const p = JSON.parse(locator)?.locations?.position;
    return typeof p === 'number' && p > 0 ? p : null;
  } catch {
    return null;
  }
}

/**
 * O livro aberto: página corrente pela página canônica do índice (RN-02.12) no EPUB, ou pela
 * posição do Readium no PDF, que entra sem índice (Q5).
 */
export function textosDoLivro(
  obra: LivroNaMesa,
  totalCaracteres: number | null
): Textos & { pagina: number | null; folios: { esquerda: number | null; direita: number | null } } {
  const curto = tituloCurto(obra.titulo);
  const inteiro = umaLinha(obra.titulo);
  const indexado = obra.formato === 'epub' && totalCaracteres && totalCaracteres > 0;
  const pagina = indexado
    ? paginaCanonica(Math.round(obra.progresso * totalCaracteres))
    : posicaoDoPdf(obra.locator);

  if (pagina === null) {
    return {
      etiqueta: `Continuar · ${curto} · ${pct(obra.progresso)}%`,
      rotulo: `Continuar lendo ${inteiro}, ${pct(obra.progresso)}% lido`,
      pagina,
      folios: { esquerda: null, direita: null },
    };
  }

  const de = indexado ? ` de ${totalDePaginas(totalCaracteres)}` : '';
  return {
    etiqueta: `Continuar · ${curto} · p. ${pagina}`,
    rotulo: `Continuar lendo ${inteiro}, página ${pagina}${de}`,
    pagina,
    folios: { esquerda: pagina > 1 ? pagina - 1 : null, direita: pagina },
  };
}

/**
 * Deslizar o livro: entre os livros em leitura, qual fica aberto na mesa e quem aparece pela
 * metade em cada borda. Com 3 ou mais, as pontas se encontram; com 2, o outro fica de um lado só.
 * Se o escolhido saiu da leitura, volta ao lido mais recentemente.
 */
export function carrosselDaMesa<T extends { id: string }>(
  livros: readonly T[],
  escolhido: string | null
): { atual: T | null; indice: number; total: number; anterior: T | null; proximo: T | null } {
  const total = livros.length;
  const achado = livros.findIndex((o) => o.id === escolhido);
  const indice = Math.max(achado, 0);
  const em = (i: number) => livros[(i + total) % total] ?? null;
  const daVolta = total >= 3;
  return {
    atual: livros[indice] ?? null,
    indice,
    total,
    anterior: total < 2 || (!daVolta && indice === 0) ? null : em(indice - 1),
    proximo: total < 2 || (!daVolta && indice === total - 1) ? null : em(indice + 1),
  };
}

export const textosDaPosicao = (indice: number, total: number) =>
  `Livro ${indice + 1} de ${total} em leitura`;

/** A capa que aparece pela metade na borda da mesa, e o atalho no menu do livro aberto. */
export function textosDoVizinho(
  obra: { titulo: string; progresso: number },
  lado: 'anterior' | 'proximo'
): { menu: string; rotulo: string } {
  const titulo = umaLinha(obra.titulo);
  const nome = lado === 'proximo' ? 'Próximo' : 'Anterior';
  return {
    menu: `${nome}: ${titulo}`,
    rotulo: `${nome} livro em leitura: ${titulo}, ${pct(obra.progresso)}% lido. Toque para pôr na mesa`,
  };
}

type Contagens = { lendo: number; em_pausa: number; quero_ler: number; total: number };

/**
 * A biblioteca, desenhada como três lombadas: o total de livros vai na etiqueta, e o leitor de
 * tela ouve as três contagens (RN-DV.3, RN-DV.4). `curta`: na fileira compacta o total não cabe.
 */
export function textosDaBiblioteca(c: Contagens, curta = false): Textos {
  if (c.total === 0) {
    return { etiqueta: curta ? 'Biblioteca' : 'Biblioteca · vazia', rotulo: 'Biblioteca, vazia' };
  }
  return {
    etiqueta: curta
      ? 'Biblioteca'
      : `Biblioteca · ${c.total} ${c.total === 1 ? 'livro' : 'livros'}`,
    rotulo: `Biblioteca: ${c.lendo} lendo, ${c.em_pausa} em pausa, ${c.quero_ler} quero ler`,
  };
}

/** A bandeja de entrada. Na mesa vazia ela é o convite (Q13). */
export function textosDaBandeja(mesaVazia: boolean): Textos {
  return mesaVazia
    ? {
        etiqueta: 'Ponha um livro na mesa',
        rotulo: 'Ponha um livro na mesa: importar um EPUB ou PDF seu',
      }
    : {
        etiqueta: 'Importar',
        rotulo: 'Importar: adicionar um EPUB ou PDF seu',
      };
}

/** Onde um objeto fica na composição, o tamanho final dele e a etiqueta presa a ele. */
export type Lugar = {
  left: number;
  top: number;
  largura: number;
  altura: number;
  /** O desenho sobre o tamanho original dele. */
  escala: number;
  rotacao: string;
  etiquetaEm: { left?: number; right?: number; top?: number; bottom?: number };
};

type Caixa = { x: number; y: number; w: number; h: number };

/**
 * Uma composição da mesa: a prancha em que os objetos são desenhados, escalada para caber entre a
 * barra de status e a de gestos e centrada na sobra.
 */
export type Composicao = {
  largura: number;
  altura: number;
  cabeca: { left: number; top: number };
  ajustes: Lugar;
  livro: Lugar;
  anterior: Lugar;
  proximo: Lugar;
  /** A altura das fitas marcadoras, centradas sobre o livro. */
  fitas: number;
  jardim: Lugar;
  desempenho: Lugar;
  biblioteca: Lugar;
  bandeja: Lugar;
  /** Na mesa vazia, a bandeja cresce, vai para o lugar do livro, sob a luz, e é o convite (Q13). */
  bandejaVazia: Lugar;
  /** A etiqueta da Biblioteca sem o total, e as lombadas sem a margem em volta do desenho. */
  fileira: boolean;
  /** Trocando de livro, o aberto se fecha sobre a capa vizinha, que está inteira (RN-DV.12). */
  fechaAoTrocar: boolean;
  /** Quanto o livro anda ao ser trocado. */
  percurso: number;
  /** Quanto ele desce no caminho, quando as vizinhas estão abaixo dele. */
  descida: number;
  /** Quanto a luminária se desloca do lugar dela na prancha do celular. */
  luminaria: { dx: number; dy: number };
  luz: {
    /** Quanto a penumbra passa da composição, para cobrir a mesa toda. */
    folga: number;
    penumbra: { cx: number; cy: number; rx: number; ry: number };
    feixe: Caixa;
    poca: Caixa;
  };
};

// O tamanho original de cada desenho, o das peças em componentes/mesa.
export const LIVRO = { largura: 330, altura: 236 };
export const CAPA = { largura: 118, altura: 150 };
export const PLACA = { largura: 160, altura: 82 };
export const LOMBADAS = { largura: 200, altura: 150 };
/** As lombadas sem a margem do desenho, para não invadirem o vizinho na fileira. */
export const LOMBADAS_JUSTAS = { largura: 116, altura: 110 };
export const BANDEJA = { largura: 156, altura: 104 };

const pousar = (
  desenho: { largura: number; altura: number },
  escala: number,
  left: number,
  top: number,
  rotacao: string,
  etiquetaEm: Lugar['etiquetaEm'] = {}
): Lugar => ({
  left,
  top,
  largura: desenho.largura * escala,
  altura: desenho.altura * escala,
  escala,
  rotacao,
  etiquetaEm,
});

/**
 * As cinco mesas. `prancha` é a do celular (mockup B v2, 390 × 836). `compacta` é a do passaporte
 * fechado e da meia tela (RN-DV.13, RN-DV.16). `dobra` é a do aparelho aberto, com a lombada do
 * livro na dobradiça e os objetos numa fileira embaixo, dois em cada metade (RN-DV.12); as duas
 * vêm de mockups/ideacao/fold8-passaporte.html. `dobraAlta` é a mesma mesa na tela quase quadrada
 * do Fold 8 Ultra (RN-DV.17), de mockups/ideacao/fold8-ultra.html: as vizinhas ficam na borda.
 * `concha` é a do Flip (RN-DV.19), de mockups/ideacao/flip8.html: o livro na metade de baixo, os
 * objetos na de cima. A dobra fica no meio exato da altura dela.
 */
export const COMPOSICOES: Record<
  'prancha' | 'compacta' | 'dobra' | 'dobraAlta' | 'concha',
  Composicao
> = {
  prancha: {
    largura: 390,
    altura: 836,
    cabeca: { left: 18, top: 18 },
    ajustes: pousar(PLACA, 0.86, 0, 96, '-2deg', { left: 2, bottom: -6 }),
    livro: pousar(LIVRO, 1, 30, 198, '-2deg', { left: 18, bottom: -14 }),
    anterior: pousar(CAPA, 1, -68, 241, '6deg'),
    proximo: pousar(CAPA, 1, 340, 241, '-5deg'),
    fitas: 171,
    jardim: pousar({ largura: 156, altura: 156 }, 1, 24, 452, '0deg', { left: 84, top: 118 }),
    desempenho: pousar({ largura: 146, altura: 176 }, 1, 214, 454, '2deg', {
      left: -6,
      bottom: 2,
    }),
    biblioteca: pousar(LOMBADAS, 0.93, 16, 636, '-1.5deg', { left: 4, top: 124 }),
    bandeja: pousar(BANDEJA, 0.94, 212, 654, '2deg', { left: 12, bottom: -12 }),
    bandejaVazia: pousar(BANDEJA, 1.35, 89.7, 230, '-2deg', { left: 12, bottom: -12 }),
    fileira: false,
    fechaAoTrocar: false,
    percurso: 220,
    descida: 0,
    luminaria: { dx: 0, dy: 0 },
    luz: {
      folga: 400,
      penumbra: { cx: 195, cy: 308, rx: 216, ry: 293 },
      feixe: { x: -38, y: 4, w: 420, h: 440 },
      poca: { x: -30, y: 76, w: 450, h: 440 },
    },
  },
  compacta: {
    largura: 480,
    altura: 696,
    cabeca: { left: 22, top: 18 },
    ajustes: pousar(PLACA, 0.825, 20, 60, '-2deg', { left: 4, bottom: -9 }),
    livro: pousar(LIVRO, 400 / LIVRO.largura, 40, 170, '-1.5deg', { left: 22, bottom: -14 }),
    anterior: pousar(CAPA, 1, -52, 226, '6deg'),
    proximo: pousar(CAPA, 1, 414, 226, '-5deg'),
    fitas: 142,
    jardim: pousar({ largura: 110, altura: 110 }, 1, 16, 536, '0deg', { left: 22, top: 114 }),
    desempenho: pousar({ largura: 94, altura: 113 }, 1, 142, 532, '2deg', { left: 0, top: 118 }),
    biblioteca: pousar(LOMBADAS_JUSTAS, 0.95, 243, 544, '-1deg', { left: 12, top: 107 }),
    bandeja: pousar(BANDEJA, 0.72, 356, 558, '2deg', { left: 14, top: 92 }),
    bandejaVazia: pousar(BANDEJA, 1.6, 115, 210, '-2deg', { left: 12, bottom: -12 }),
    fileira: true,
    fechaAoTrocar: false,
    percurso: 270,
    descida: 0,
    luminaria: { dx: 106, dy: -24 },
    luz: {
      folga: 200,
      penumbra: { cx: 240, cy: 330, rx: 330, ry: 430 },
      feixe: { x: 20, y: -20, w: 470, h: 440 },
      poca: { x: -10, y: 60, w: 500, h: 480 },
    },
  },
  dobra: {
    largura: 1024,
    altura: 712,
    cabeca: { left: 30, top: 20 },
    ajustes: pousar(PLACA, 0.94, 30, 66, '-2deg', { left: 6, bottom: -9 }),
    livro: pousar(LIVRO, 580 / LIVRO.largura, 222, 48, '0deg', { left: 32, bottom: -14 }),
    anterior: pousar(CAPA, 1.4, 28, 204, '-4deg'),
    proximo: pousar(CAPA, 1.4, 831, 204, '4deg'),
    fitas: 18,
    jardim: pousar({ largura: 142, altura: 142 }, 1, 92, 538, '0deg', { left: 24, top: 146 }),
    desempenho: pousar({ largura: 128, altura: 154 }, 1, 332, 528, '2deg', { left: 12, top: 158 }),
    biblioteca: pousar(LOMBADAS_JUSTAS, 1.35, 565, 541, '-1deg', { left: 2, top: 147 }),
    bandeja: pousar(BANDEJA, 1.077, 782, 556, '2deg', { left: 30, top: 124 }),
    bandejaVazia: pousar(BANDEJA, 2.2, 340, 130, '0deg', { left: 24, bottom: -14 }),
    fileira: false,
    fechaAoTrocar: true,
    percurso: 402,
    descida: 0,
    luminaria: { dx: 646, dy: -24 },
    luz: {
      folga: 160,
      penumbra: { cx: 512, cy: 340, rx: 760, ry: 520 },
      feixe: { x: 330, y: -20, w: 690, h: 520 },
      poca: { x: 112, y: -30, w: 800, h: 580 },
    },
  },
  dobraAlta: {
    largura: 864,
    altura: 908,
    cabeca: { left: 24, top: 20 },
    ajustes: pousar(PLACA, 1, 24, 68, '-2deg', { left: 6, bottom: -9 }),
    livro: pousar(LIVRO, 620 / LIVRO.largura, 122, 194, '0deg', { left: 32, bottom: -14 }),
    anterior: pousar(CAPA, 1.27, -58, 304, '5deg'),
    proximo: pousar(CAPA, 1.27, 772, 304, '-5deg'),
    fitas: 164,
    jardim: pousar({ largura: 150, altura: 150 }, 1, 34, 716, '0deg', { left: 24, top: 154 }),
    desempenho: pousar({ largura: 136, altura: 164 }, 1, 244, 708, '2deg', { left: 14, top: 168 }),
    biblioteca: pousar(LOMBADAS_JUSTAS, 1.2, 478, 726, '-1deg', { left: 0, top: 137 }),
    bandeja: pousar(BANDEJA, 1.05, 668, 742, '2deg', { left: 30, top: 121 }),
    bandejaVazia: pousar(BANDEJA, 2.2, 260, 300, '0deg', { left: 24, bottom: -14 }),
    fileira: false,
    fechaAoTrocar: true,
    percurso: 415,
    descida: 0,
    luminaria: { dx: 486, dy: -24 },
    luz: {
      folga: 160,
      penumbra: { cx: 432, cy: 430, rx: 680, ry: 640 },
      feixe: { x: 190, y: -20, w: 670, h: 640 },
      poca: { x: 52, y: 90, w: 760, h: 640 },
    },
  },
  concha: {
    largura: 360,
    altura: 840,
    cabeca: { left: 16, top: 32 },
    ajustes: pousar(PLACA, 0.75, 16, 68, '-2deg', { left: 4, top: 56 }),
    livro: pousar(LIVRO, 328 / LIVRO.largura, 16, 474, '-1deg', { left: 16, top: 222 }),
    anterior: pousar(CAPA, 0.93, 46, 728, '-4deg'),
    proximo: pousar(CAPA, 0.93, 204, 734, '3deg'),
    fitas: 446,
    jardim: pousar({ largura: 100, altura: 100 }, 1, 34, 160, '0deg', { left: 22, top: 104 }),
    desempenho: pousar({ largura: 90, altura: 108 }, 1, 220, 150, '2deg', { left: 0, top: 112 }),
    biblioteca: pousar(LOMBADAS_JUSTAS, 0.75, 42, 294, '-1.5deg', { left: -4, top: 87 }),
    bandeja: pousar(BANDEJA, 0.72, 208, 304, '2deg', { left: 18, top: 81 }),
    bandejaVazia: pousar(BANDEJA, 1.6, 55, 500, '-2deg', { left: 12, bottom: -12 }),
    fileira: true,
    fechaAoTrocar: true,
    percurso: 79,
    descida: 212,
    luminaria: { dx: -10, dy: -22 },
    luz: {
      folga: 200,
      penumbra: { cx: 180, cy: 520, rx: 290, ry: 480 },
      feixe: { x: -40, y: -10, w: 400, h: 640 },
      poca: { x: -40, y: 380, w: 440, h: 400 },
    },
  },
};

/** A maior sobra de altura que a mesa do Flip espalha entre as fileiras. */
const SOBRA_DA_CONCHA = 90;

/**
 * A mesa do Flip na altura desta janela (RN-DV.24): o que passa do desenho de referência vira
 * espaço entre as fileiras, mais embaixo que em cima, e a dobra continua no meio. `topo` é a
 * altura da barra de status: a data desce o que for preciso para não ficar atrás dela.
 */
export function composicaoDaConcha(
  janela: { largura: number; altura: number },
  topo: number
): Composicao {
  const c = COMPOSICOES.concha;
  const escala = janela.largura / c.largura;
  const sobra = Math.min(SOBRA_DA_CONCHA, Math.max(0, janela.altura / escala - c.altura));
  const descer = (lugar: Lugar, parte: number): Lugar => ({
    ...lugar,
    top: lugar.top + sobra * parte,
  });
  return {
    ...c,
    altura: c.altura + sobra,
    cabeca: { ...c.cabeca, top: Math.max(c.cabeca.top, topo / escala + 3) },
    jardim: descer(c.jardim, 0.3),
    desempenho: descer(c.desempenho, 0.3),
    biblioteca: descer(c.biblioteca, 0.5),
    bandeja: descer(c.bandeja, 0.5),
    fitas: c.fitas + sobra * 1.3,
    livro: descer(c.livro, 1.4),
    bandejaVazia: descer(c.bandejaVazia, 1),
    anterior: descer(c.anterior, 1.8),
    proximo: descer(c.proximo, 1.8),
    descida: c.descida + sobra * 0.4,
  };
}

/**
 * A mesa do Flip se encaixa na tela inteira, e não entre as áreas seguras: assim a dobra da
 * composição cai na do aparelho. As capas vizinhas passam de propósito da borda de baixo.
 */
export function encaixarNaDobra(
  tela: { largura: number; altura: number },
  composicao: { largura: number; altura: number }
): { escala: number; x: number; y: number } {
  return encaixarComposicao(tela, { topo: 0, baixo: 0 }, composicao);
}

export function encaixarComposicao(
  tela: { largura: number; altura: number },
  seguro: { topo: number; baixo: number },
  composicao: { largura: number; altura: number } = COMPOSICOES.prancha
): { escala: number; x: number; y: number } {
  const util = tela.altura - seguro.topo - seguro.baixo;
  const escala = Math.min(tela.largura / composicao.largura, util / composicao.altura);
  return {
    escala,
    x: (tela.largura - composicao.largura * escala) / 2,
    y: seguro.topo + (util - composicao.altura * escala) / 2,
  };
}

/** Texto grande (v2): acima de 150% de fonte, a mesa vira uma lista ordenada. */
export const FONTE_DA_MESA_EM_LISTA = 1.5;
export const mesaEmLista = (escalaDaFonte: number) => escalaDaFonte >= FONTE_DA_MESA_EM_LISTA;
