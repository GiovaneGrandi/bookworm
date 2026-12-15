import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';
import { COLUNA_DE_UMA_PAGINA } from '../janela';

/** Onde uma peça do leitor pousa: a tela toda, uma das páginas, a metade de baixo ou a coluna. */
export type LugarNoLeitor = 'tela' | 'esquerda' | 'direita' | 'baixo' | 'coluna';

/**
 * O que se abre durante a leitura (ajustes, busca, estojo, ficha de início) ocupa o lugar que o
 * arranjo do leitor manda (RN-DV.14, RN-DV.25). A peça continua se ancorando nas bordas, como na
 * tela toda; só a moldura muda, e o toque fora dela passa para a página.
 */
export function BwLugarNoLeitor({
  lugar,
  children,
}: {
  lugar: LugarNoLeitor;
  children: ReactNode;
}) {
  const seguro = useSafeAreaInsets();
  // Na metade de baixo não há barra de status para desviar.
  const recuos = lugar === 'baixo' ? { ...seguro, top: 0 } : seguro;
  return (
    <View pointerEvents="box-none" style={[estilos.tela, estilos[lugar]]}>
      <SafeAreaInsetsContext.Provider value={recuos}>{children}</SafeAreaInsetsContext.Provider>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  esquerda: { right: '50%' },
  direita: { left: '50%' },
  baixo: { top: '50%' },
  coluna: {
    left: '50%',
    right: 'auto',
    width: COLUNA_DE_UMA_PAGINA,
    transform: [{ translateX: -COLUNA_DE_UMA_PAGINA / 2 }],
  },
});
