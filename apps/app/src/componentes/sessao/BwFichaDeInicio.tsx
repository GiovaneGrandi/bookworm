import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';
import { quandoNaFicha } from '../../sessao';
import { giro } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { BwBotao } from '../BwBotao';

/**
 * A ficha datada pousada sobre o pé do texto (RN-03.5): o livro está aberto, mas a virada só se
 * solta com Iniciar sessão. Cada tentativa de virar a página (`chamado` cresce) a faz saltar.
 */
export function BwFichaDeInicio({
  pagina,
  consultando,
  base,
  chamado,
  onIniciar,
}: {
  /** Onde ela está ("p. 47"), ou null se ainda não se sabe. */
  pagina: string | null;
  /** Depois de um salto (RN-03.5a): começar dali é escolha, não volta ao marcador. */
  consultando: boolean;
  base: number;
  chamado: number;
  onIniciar: () => void;
}) {
  const reduzir = useReducedMotion();
  const salto = useSharedValue(0);
  useEffect(() => {
    if (chamado === 0 || reduzir) return;
    salto.value = withSequence(withTiming(-9, { duration: 120 }), withTiming(0, { duration: 180 }));
  }, [chamado, reduzir, salto]);
  const estiloDoSalto = useAnimatedStyle(() => ({ transform: [{ translateY: salto.value }] }));

  return (
    <Animated.View style={[estilos.lugar, { bottom: base }, estiloDoSalto]}>
      <View style={estilos.ficha} accessibilityRole="summary">
        <Text style={estilos.quando}>{quandoNaFicha(new Date())}</Text>
        <Text style={estilos.titulo}>
          {!pagina
            ? 'Iniciar a leitura'
            : consultando
              ? `Começar daqui, na ${pagina}?`
              : `Você parou na ${pagina}`}
        </Text>
        <BwBotao
          rotulo="Iniciar sessão"
          variante="primario"
          onPress={onIniciar}
          rotuloAcessivel="Iniciar sessão de leitura. Até lá, a página não vira."
        />
      </View>
    </Animated.View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  lugar: { position: 'absolute', left: theme.esp[5], right: theme.esp[5] },
  ficha: {
    gap: theme.esp[2],
    padding: theme.esp[5],
    backgroundColor: theme.sup.papel.fundo,
    borderTopWidth: 3,
    borderTopColor: theme.sup.papel.acento,
    boxShadow: theme.sup.papel.sombra.erguido,
    transform: [{ rotate: giro.rotulo }],
  },
  quando: { ...tipo.kicker, color: theme.sup.papel.acento },
  titulo: { ...tipo.realce, color: theme.sup.papel.tinta },
}));
