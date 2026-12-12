import type { Aba } from '@bookworm/core';

/**
 * O cabeçalho do leitor tem um só ícone de ajustes. Ele abre o fichário em tela cheia, com as
 * três fichas trocadas pelas orelhas; a maior parte dos controles já mostra a própria prévia
 * (amostras de luz, retalhos de papel, espécimes de letra, folhas de prova).
 */
export const AJUSTES_DO_LEITOR: { rotulo: string; fichas: readonly Aba[] } = {
  rotulo: 'Ajustes de leitura: luz, fonte e formatação da página',
  fichas: ['luz', 'letra', 'pagina'],
};

/** Os ajustes abrem na última ficha usada; na primeira vez, na luz. */
export function abrirAjustes(ultima: Aba | null): Aba {
  return ultima ?? 'luz';
}
