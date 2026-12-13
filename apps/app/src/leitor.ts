import type { Aba } from '@bookworm/core';
import type { Locator } from 'react-native-readium';

/**
 * Os ícones do cabeçalho do leitor, cada um com um grupo do painel: o sol abre a luz, o "Aa" só a
 * fonte e os tamanhos, a folha a formatação da página. O painel desce de baixo do título, como
 * uma persiana, e o rodapé fica só com a navegação.
 */
export const ICONES_DO_LEITOR: readonly { aba: Aba; rotulo: string }[] = [
  { aba: 'luz', rotulo: 'Luz: temperatura, brilho e tema' },
  { aba: 'letra', rotulo: 'Letra: fonte, corpo e entrelinha' },
  { aba: 'pagina', rotulo: 'Página: margens, alinhamento e o que aparece no pé' },
];

/** Tocar num ícone abre o grupo dele; tocar de novo no mesmo fecha o painel. */
export function tocarIcone(aberta: Aba | null, tocada: Aba): Aba | null {
  return aberta === tocada ? null : tocada;
}

/**
 * Onde o leitor reabre o livro (RN-02.9). O Readium guarda, junto da posição, o começo do parágrafo
 * em que a página começa; se a posição o leva junto, ele procura esse texto e reabre na página onde
 * o parágrafo começa, que pode ser a anterior, e a cada volta recua mais. A fração da página dentro
 * do capítulo é exata: é por ela que se volta.
 */
export function ondeReabrir(locator: Locator | undefined): Locator | undefined {
  if (!locator) return undefined;
  const { text: _paragrafo, ...semTexto } = locator;
  return semTexto;
}
