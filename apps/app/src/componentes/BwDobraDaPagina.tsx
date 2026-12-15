import { Image, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { degradeEmImagem } from './degradeEmImagem';

/**
 * A sombra entre as duas páginas do leitor aberto, sobre a dobradiça (RN-DV.14). Uma imagem, e não
 * um Canvas: ver `degradeEmImagem`.
 */
export function BwDobraDaPagina() {
  const { theme } = useUnistyles();
  const uri = degradeEmImagem(['transparent', theme.arte.livro.dobra, 'transparent']);
  if (!uri) return null;
  return (
    // A View leva o `pointerEvents`: sozinha, a imagem engolia o toque no meio do livro.
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={estilos.dobra}
    >
      <Image source={{ uri }} resizeMode="stretch" fadeDuration={0} style={estilos.imagem} />
    </View>
  );
}

const estilos = StyleSheet.create({
  dobra: { position: 'absolute', left: '44%', width: '12%', top: 0, bottom: 0 },
  imagem: { width: '100%', height: '100%' },
});
