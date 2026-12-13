import { Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { rotuloDaVolta } from '../../indiceDoLivro';
import { ALVO_MINIMO, giro } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';

/**
 * Depois de um salto (busca, sumário, página, grifo), uma tira pousada no alto diz de onde ela
 * saiu e leva de volta. Ela some quando a leitora continua lendo dali (RN-02.9a).
 */
export function BwTiraDeVolta({
  pagina,
  topo,
  onVoltar,
}: {
  pagina: number | null;
  topo: number;
  onVoltar: () => void;
}) {
  return (
    <View style={[estilos.tira, { top: topo }]}>
      <Text style={estilos.texto} numberOfLines={1}>
        {rotuloDaVolta(pagina)}
      </Text>
      <Pressable
        onPress={onVoltar}
        accessibilityRole="button"
        accessibilityLabel={`${rotuloDaVolta(pagina)}. Voltar lá`}
        style={({ pressed }) => [estilos.botao, pressed && { transform: [{ translateY: 2 }] }]}
      >
        <Text style={estilos.botaoTexto}>Voltar lá</Text>
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  tira: {
    position: 'absolute',
    left: theme.esp[5],
    right: theme.esp[5],
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[3],
    paddingLeft: theme.esp[5],
    backgroundColor: theme.sup.mesa.fundo,
    boxShadow: theme.sup.mesa.sombra.erguido,
    transform: [{ rotate: giro.plaqueta }],
  },
  texto: { ...tipo.microcopy, flex: 1, color: theme.sup.mesa.tinta },
  botao: {
    minHeight: ALVO_MINIMO,
    justifyContent: 'center',
    paddingHorizontal: theme.esp[5],
    backgroundColor: theme.semantico.papel.acaoPrimaria,
  },
  botaoTexto: { ...tipo.kicker, color: theme.semantico.papel.acaoPrimariaTinta },
}));
