import { useEffect } from 'react';
import { BackHandler, Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { ALVO_MINIMO, giro } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { BwBotao } from '../BwBotao';

type Props = {
  pergunta: string;
  explicacao: string;
  /** O rótulo do botão que confirma. */
  confirmar: string;
  onConfirmar: () => void;
  onCancelar: () => void;
};

/**
 * Uma ficha pousada sobre a mesa escurecida, pedindo confirmação antes de uma ação que não se
 * desfaz. Tocar fora dela, "Cancelar" ou o voltar do sistema desistem.
 */
export function Confirmacao({ pergunta, explicacao, confirmar, onConfirmar, onCancelar }: Props) {
  // Registrado depois do voltar do leitor, este é ouvido primeiro: fecha só a confirmação.
  useEffect(() => {
    const assinatura = BackHandler.addEventListener('hardwareBackPress', () => {
      onCancelar();
      return true;
    });
    return () => assinatura.remove();
  }, [onCancelar]);

  return (
    <View style={estilos.camada} accessibilityViewIsModal>
      <Pressable
        style={estilos.fundo}
        onPress={onCancelar}
        accessibilityRole="button"
        accessibilityLabel="Cancelar"
      />
      <View style={estilos.ficha} accessibilityRole="alert">
        <Text style={estilos.pergunta}>{pergunta}</Text>
        <Text style={estilos.explicacao}>{explicacao}</Text>
        <View style={estilos.botoes}>
          <View style={estilos.botao}>
            <BwBotao rotulo="Cancelar" onPress={onCancelar} />
          </View>
          <View style={estilos.botao}>
            <BwBotao rotulo={confirmar} variante="primario" onPress={onConfirmar} />
          </View>
        </View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  camada: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    paddingHorizontal: theme.esp[6],
  },
  fundo: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    minHeight: ALVO_MINIMO,
    backgroundColor: theme.sup.mesa.fundo,
    opacity: 0.82,
  },
  ficha: {
    gap: theme.esp[4],
    padding: theme.esp[6],
    backgroundColor: theme.sup.papel.fundo,
    borderWidth: 1,
    borderColor: theme.sup.papel.borda,
    boxShadow: theme.sup.papel.sombra.flutuante,
    transform: [{ rotate: giro.plaqueta }],
  },
  pergunta: {
    ...tipo.dadoTabular,
    fontVariant: undefined,
    color: theme.sup.papel.tinta,
  },
  explicacao: {
    ...tipo.corpo,
    color: theme.sup.papel.tintaFraca,
  },
  botoes: {
    flexDirection: 'row',
    gap: theme.esp[3],
    paddingTop: theme.esp[2],
  },
  botao: {
    flex: 1,
  },
}));
