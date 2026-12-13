import { ScrollView, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { giro } from '../../tema/geometria';
import { FichaEstudo } from '../painel/FichaEstudo';
import type { ModoEstudo } from './useModoEstudo';

/**
 * bw-ficha-estudo: a ficha do modo estudo (RN-02.29), pousada logo abaixo do cabeçalho do leitor
 * pelo botão próprio dele. Vale só para este livro, por isso não mora nos ajustes gerais.
 * Toque fora dela volta ao texto (a camada é do leitor).
 */
export function BwFichaEstudo({
  modo,
  idiomaDoLivro,
  alturaMaxima,
}: {
  modo: ModoEstudo;
  idiomaDoLivro: string;
  alturaMaxima: number;
}) {
  return (
    <View style={[estilos.ficha, { maxHeight: alturaMaxima }]} accessibilityViewIsModal>
      <ScrollView contentContainerStyle={estilos.conteudo} bounces={false}>
        <FichaEstudo modo={modo} idiomaDoLivro={idiomaDoLivro} />
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  ficha: {
    marginHorizontal: theme.esp[3],
    marginTop: theme.esp[1],
    backgroundColor: theme.sup.papel.fundo,
    borderWidth: 1,
    borderColor: theme.sup.papel.borda,
    boxShadow: theme.sup.papel.sombra.flutuante,
    transform: [{ rotate: giro.plaqueta }],
  },
  conteudo: {
    paddingHorizontal: theme.esp[5],
    paddingVertical: theme.esp[4],
  },
}));
