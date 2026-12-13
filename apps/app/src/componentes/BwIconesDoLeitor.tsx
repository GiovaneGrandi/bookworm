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

/** Uma linha de texto e, logo abaixo, a tira com a tradução: o modo estudo (RN-02.29). */
const ESTUDO = 'M4 5.5h16 M4 9h11 M4.5 12.5h15v7h-15z M7.5 15.5h9 M7.5 17.5h5.5';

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
