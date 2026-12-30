import { Pressable, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import type { Lugar } from '../../mesa';
import { ALVO_MINIMO } from '../../tema/geometria';
import { BwCapaFechada } from './BwCapaFechada';

/**
 * Deslizar o livro: o livro em leitura ao lado do aberto, fechado e pela metade na borda da mesa,
 * como quem diz "tem mais aqui"; com o aparelho aberto, inteiro, na linha do livro (RN-DV.12).
 * Tocar nele traz esse livro para a mesa.
 */
export function BwVizinhoNaBorda({
  titulo,
  rotulo,
  lugar,
  coberto = false,
  onTrazer,
}: {
  titulo: string;
  rotulo: string;
  lugar: Lugar;
  /** Debaixo de uma folha: o leitor de tela não passa por ele. */
  coberto?: boolean;
  onTrazer: () => void;
}) {
  return (
    <Pressable
      onPress={onTrazer}
      importantForAccessibility={coberto ? 'no-hide-descendants' : 'auto'}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      hitSlop={ALVO_MINIMO / 4}
      style={[
        estilos.lugar,
        { left: lugar.left, top: lugar.top, width: lugar.largura, height: lugar.altura },
      ]}
    >
      {({ pressed }) => (
        <View style={[{ transform: [{ rotate: lugar.rotacao }] }, pressed && estilos.pressionado]}>
          <View style={[estilos.escala, { transform: [{ scale: lugar.escala }] }]}>
            <BwCapaFechada titulo={titulo} />
          </View>
        </View>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  lugar: {
    position: 'absolute',
    zIndex: 3,
    minHeight: ALVO_MINIMO,
  },
  escala: { transformOrigin: 'left top' },
  pressionado: { transform: [{ translateY: 2 }] },
});
