import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { tipo } from '../../tema/tipografia';
import { BwBotao } from '../BwBotao';

/** No menu do leitor, com a sessão correndo: quanto já foi e o Encerrar (RN-03.5b). */
export function BwFaixaDaSessao({
  minutos,
  onEncerrar,
}: {
  minutos: number;
  onEncerrar: () => void;
}) {
  const tempo = minutos < 1 ? 'começou agora' : `${minutos} min de leitura`;
  return (
    <View style={estilos.faixa} accessibilityLabel={`Sessão em curso, ${tempo}`}>
      <View style={estilos.texto}>
        <Text style={estilos.kicker}>Sessão em curso</Text>
        <Text style={estilos.tempo}>{tempo}</Text>
      </View>
      <BwBotao rotulo="Encerrar sessão" superficie="mesa" onPress={onEncerrar} />
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  faixa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[4],
    paddingHorizontal: theme.esp[5],
    paddingVertical: theme.esp[3],
    backgroundColor: theme.sup.mesa.fundo,
  },
  texto: { flex: 1 },
  kicker: { ...tipo.kicker, color: theme.sup.mesa.acento },
  tempo: { ...tipo.corpo, color: theme.sup.mesa.tinta },
}));
