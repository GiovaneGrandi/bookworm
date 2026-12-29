import type { Aba } from '@bookworm/core';
import { Image, Pressable } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { AJUSTES_DO_LEITOR } from '../leitor';
import { ALVO_MINIMO } from '../tema/geometria';
import { iconeEmImagem } from './iconeEmImagem';

// Traços na grade de 24, no mesmo estilo dos ícones da barra de navegação. As orelhas do
// fichário usam o sol e a folha; o "Aa" delas é letra de verdade.
export const TRACOS: Record<Exclude<Aba, 'letra'>, string> = {
  luz: 'M16.2 12a4.2 4.2 0 1 1-8.4 0a4.2 4.2 0 1 1 8.4 0z M12 2.8v2.4 M12 18.8v2.4 M2.8 12h2.4 M18.8 12h2.4 M5.5 5.5l1.7 1.7 M16.8 16.8l1.7 1.7 M5.5 18.5l1.7-1.7 M16.8 7.2l1.7-1.7',
  pagina: 'M6 3.5h8.5l3.5 3.5v13.5H6z M14.5 3.5V7H18 M8.8 11h6.4 M8.8 14h6.4 M8.8 17h4.2',
};

/** Três réguas com os cursores em alturas diferentes: os ajustes. */
const AJUSTES =
  'M3.5 7h7.5 M15 7h5.5 M15 7a2 2 0 1 1-4 0a2 2 0 1 1 4 0z M3.5 12h2.5 M10 12h10.5 M10 12a2 2 0 1 1-4 0a2 2 0 1 1 4 0z M3.5 17h10.5 M18 17h2.5 M18 17a2 2 0 1 1-4 0a2 2 0 1 1 4 0z';
const LADO = 22;

/** A lupa: abre a ficha do livro, com a busca, o sumário e os grifos (LEI-13). */
export const LUPA = 'M16.5 10.5a6 6 0 1 1-12 0a6 6 0 1 1 12 0z M14.8 14.8l5.7 5.7';

/** O botão da lupa no cabeçalho do leitor. */
export function BwIconeDeBusca({ onTocar }: { onTocar: () => void }) {
  const { theme } = useUnistyles();
  const uri = iconeEmImagem(LUPA, theme.sup.mesa.tinta, LADO);
  return (
    <Pressable
      onPress={onTocar}
      accessibilityRole="button"
      accessibilityLabel="Buscar no livro, sumário e grifos"
      style={({ pressed }) => [estilos.icone, pressed && estilos.pressionado]}
    >
      {uri && <Image source={{ uri }} style={estilos.imagem} fadeDuration={0} />}
    </Pressable>
  );
}

/** O ícone de ajustes do cabeçalho do leitor: abre os ajustes em tela cheia. */
export function BwIconeDeAjustes({ onTocar }: { onTocar: () => void }) {
  const { theme } = useUnistyles();
  const uri = iconeEmImagem(AJUSTES, theme.sup.mesa.tinta, LADO);
  return (
    <Pressable
      onPress={onTocar}
      accessibilityRole="button"
      accessibilityLabel={AJUSTES_DO_LEITOR.rotulo}
      style={({ pressed }) => [estilos.icone, pressed && estilos.pressionado]}
    >
      {uri && <Image source={{ uri }} style={estilos.imagem} fadeDuration={0} />}
    </Pressable>
  );
}

/** Livro aberto com texto nas duas páginas, como as edições bilíngues: o modo estudo (RN-02.29). */
const ESTUDO =
  'M12 6.5c-2.2-1.6-5.2-2.1-8.5-1.6v13.2c3.3-.5 6.3 0 8.5 1.6c2.2-1.6 5.2-2.1 8.5-1.6V4.9c-3.3-.5-6.3 0-8.5 1.6z M12 6.5v13.2 M6 9.5h3.5 M6 12.5h3.5 M14.5 9.5h3.5 M14.5 12.5h3.5';

/** O botão do modo estudo, ao lado dos ajustes: o traço ganha o âmbar com o modo ligado. */
export function BwIconeDeEstudo({ ligado, onTocar }: { ligado: boolean; onTocar: () => void }) {
  const { theme } = useUnistyles();
  const uri = iconeEmImagem(ESTUDO, ligado ? theme.sup.mesa.acento : theme.sup.mesa.tinta, LADO);
  return (
    <Pressable
      onPress={onTocar}
      accessibilityRole="button"
      accessibilityLabel={`Modo estudo, ${ligado ? 'ligado' : 'desligado'}: ler com a tradução de cada frase`}
      style={({ pressed }) => [estilos.icone, pressed && estilos.pressionado]}
    >
      {uri && <Image source={{ uri }} style={estilos.imagem} fadeDuration={0} />}
    </Pressable>
  );
}

const estilos = StyleSheet.create((theme) => ({
  icone: {
    width: ALVO_MINIMO,
    height: ALVO_MINIMO,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.esp[3],
  },
  pressionado: {
    opacity: 0.7,
  },
  imagem: { width: LADO, height: LADO },
}));
