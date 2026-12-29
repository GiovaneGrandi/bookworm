import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { BwBotao } from '../BwBotao';

/**
 * Checar a importação (RN-02.1h): o livro vira à vontade, sem sessão, e no pé só a decisão —
 * ficar com ele ou desfazer a importação.
 */
export function BwRodapeDoChecar({
  base,
  onCerto,
  onCancelar,
}: {
  base: number;
  onCerto: () => void;
  onCancelar: () => void;
}) {
  return (
    <View style={[estilos.rodape, { bottom: 0, paddingBottom: base }]}>
      <View style={estilos.linha}>
        <View style={estilos.lado}>
          <BwBotao rotulo="Cancelar importação" onPress={onCancelar} />
        </View>
        <View style={estilos.lado}>
          <BwBotao rotulo="Está certo" variante="primario" onPress={onCerto} />
        </View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  rodape: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: theme.sup.papelFundo.fundo,
    borderTopWidth: 1,
    borderTopColor: theme.sup.papelFundo.borda,
  },
  linha: {
    flexDirection: 'row',
    gap: theme.esp[3],
    padding: theme.esp[5],
  },
  lado: { flex: 1 },
}));
