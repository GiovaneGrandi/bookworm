import { Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { CORES_DE_CAPA, type NomeDeCorDeCapa } from '../../estante';
import { ALVO_MINIMO, raio } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';

const POR_FILEIRA = 4;
const FOLGA = 6;
const MARGEM = 12;

/** A altura da cartela, para o menu se posicionar sem sair da tela. */
export const ALTURA_DAS_CORES =
  Math.ceil(CORES_DE_CAPA.length / POR_FILEIRA) * (ALVO_MINIMO + FOLGA) - FOLGA + MARGEM * 2;

/** A cartela de cores da capa desenhada pelo app, dentro do menu de segurar o livro. */
export function BwCoresDaCapa({
  escolhida,
  onEscolher,
}: {
  escolhida: NomeDeCorDeCapa | null;
  onEscolher: (nome: NomeDeCorDeCapa) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Cor da capa" style={estilos.cartela}>
      {CORES_DE_CAPA.map(({ nome, rotulo, cor }) => (
        <Pressable
          key={nome}
          onPress={() => onEscolher(nome)}
          accessibilityRole="radio"
          accessibilityState={{ checked: escolhida === nome }}
          accessibilityLabel={rotulo}
          style={({ pressed }) => [
            estilos.amostra,
            { backgroundColor: cor.fundo },
            pressed && estilos.pressionada,
          ]}
        >
          {escolhida === nome && <Text style={[estilos.visto, { color: cor.tinta }]}>✓</Text>}
        </Pressable>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  cartela: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: FOLGA,
    paddingVertical: MARGEM,
    borderBottomWidth: 1,
    borderBottomColor: theme.sup.papel.borda,
  },
  amostra: {
    width: ALVO_MINIMO,
    height: ALVO_MINIMO,
    alignItems: 'center',
    justifyContent: 'center',
    ...raio.irregularM,
    borderWidth: 1,
    borderColor: theme.sup.papel.borda,
  },
  pressionada: { transform: [{ translateY: 2 }] },
  visto: { ...tipo.corpo },
}));
