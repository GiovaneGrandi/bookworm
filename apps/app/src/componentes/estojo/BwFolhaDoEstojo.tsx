import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { ALVO_MINIMO } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { BwIcone } from '../ficha/BwIcone';

/** A superfície das folhas do estojo: papel de dia, carvão nos temas escuros. */
export type SuperficieDoEstojo = 'papel' | 'carvao';

export function BotaoFechar({ cor, onPress }: { cor: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Fechar"
      style={estilos.fechar}
    >
      <BwIcone traco="tirar" cor={cor} />
    </Pressable>
  );
}

/** Uma folha tirada do estojo (dicionário, tradução, nota, guia), pousada sobre o feltro. */
export function BwFolhaDoEstojo({
  titulo,
  cabeca,
  superficie,
  onFechar,
  acoes,
  children,
}: {
  titulo: string;
  /** O que fica no lugar do título, quando ele é mais que um texto. */
  cabeca?: ReactNode;
  superficie: SuperficieDoEstojo;
  onFechar: () => void;
  acoes: ReactNode;
  children: ReactNode;
}) {
  const { theme } = useUnistyles();
  return (
    <View accessibilityLabel={titulo} style={estilos.folha(superficie)}>
      <View style={estilos.cabeca}>
        {cabeca ?? (
          <Text accessibilityRole="header" style={estilos.titulo(superficie)}>
            {titulo}
          </Text>
        )}
        <BotaoFechar cor={theme.sup[superficie].tinta} onPress={onFechar} />
      </View>
      {children}
      <View style={estilos.acoes}>{acoes}</View>
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  fechar: {
    width: ALVO_MINIMO,
    height: ALVO_MINIMO,
    alignItems: 'center',
    justifyContent: 'center',
  },
  folha: (superficie: SuperficieDoEstojo) => ({
    marginTop: theme.esp[4],
    marginHorizontal: theme.esp[4],
    paddingTop: theme.esp[1],
    paddingHorizontal: theme.esp[5],
    paddingBottom: theme.esp[5],
    backgroundColor: theme.sup[superficie].fundo,
  }),
  cabeca: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginRight: -theme.esp[4],
  },
  titulo: (superficie: SuperficieDoEstojo) => ({
    ...tipo.kickerAbertura,
    letterSpacing: 0.16 * 10.5,
    color: theme.sup[superficie].acento,
  }),
  acoes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.esp[4],
    paddingTop: theme.esp[4],
  },
}));
