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

export type AlvoDeRestaurar = Aba | 'tudo';

const NOME: Record<Aba, string> = { luz: 'Luz', letra: 'Letra', pagina: 'Página' };
const O_QUE_VOLTA: Record<Aba, string> = {
  luz: 'Temperatura, brilho, tema e os ajustes automáticos',
  letra: 'Fonte, tamanho, entrelinha, peso e espaçamentos',
  pagina: 'Margens, alinhamento, parágrafos, o jeito de passar o texto e os toques',
};
const PREDEFINICOES_FICAM = 'Suas predefinições guardadas continuam.';

/** O botão de restaurar e a confirmação que ele abre: diz o alvo e o que volta ao padrão. */
export function restaurar(alvo: AlvoDeRestaurar): {
  botao: string;
  pergunta: string;
  explicacao: string;
} {
  if (alvo === 'tudo') {
    return {
      botao: '↺ Restaurar tudo',
      pergunta: 'Restaurar tudo?',
      explicacao: `As três fichas — Luz, Letra e Página — voltam ao padrão. ${PREDEFINICOES_FICAM}`,
    };
  }
  return {
    botao: `↺ Restaurar ${NOME[alvo]}`,
    pergunta: `Restaurar a ${NOME[alvo]}?`,
    explicacao: `${O_QUE_VOLTA[alvo]} voltam ao padrão. ${PREDEFINICOES_FICAM}`,
  };
}
