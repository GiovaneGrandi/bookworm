import type { CorDeGrifo } from '@bookworm/core';
import { useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { lugarDoBalao } from '../../estojo';
import { ALVO_MINIMO, giro } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';

/** Largura do bilhete (a validar): cabe uma nota curta em três linhas a lápis. */
const LARGURA = 270;
/** Lado do losango que faz a ponta do balão. */
const PONTA = 14;

/**
 * A nota de um grifo, num bilhete de papel vegetal preso logo acima (ou abaixo) do trecho
 * tocado (RN-02.19). Ler a nota não abre o estojo; "Editar" abre, e tocar fora guarda o bilhete.
 */
export function BwBalaoDaNota({
  nota,
  cor,
  toque,
  topo,
  base,
  duasPaginas = false,
  onEditar,
  onFechar,
}: {
  nota: string;
  cor: CorDeGrifo;
  /** Onde o dedo tocou o grifo, na tela. */
  toque: { x: number; y: number };
  /** Os limites do bilhete na tela: abaixo da barra de status e acima do gesto do sistema. */
  topo: number;
  base: number;
  /** Com duas páginas, o bilhete fica na página do grifo, sem atravessar a dobra (RN-DV.14). */
  duasPaginas?: boolean;
  onEditar: () => void;
  onFechar: () => void;
}) {
  const { theme } = useUnistyles();
  const { width } = useWindowDimensions();
  const pagina = duasPaginas ? width / 2 : width;
  const inicio = duasPaginas && toque.x >= pagina ? pagina : 0;
  const [altura, setAltura] = useState<number | null>(null);
  const largura = Math.min(LARGURA, pagina - 2 * theme.esp[5]);
  const left = Math.min(
    Math.max(inicio + theme.esp[5], toque.x - largura / 2),
    inicio + pagina - theme.esp[5] - largura
  );
  const lugar = lugarDoBalao({ toque: toque.y, altura: altura ?? 0, topo, base });
  const ponta = Math.min(
    Math.max(toque.x - left - PONTA / 2, theme.esp[4]),
    largura - theme.esp[4] - PONTA
  );
  return (
    <>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onFechar}
        accessibilityRole="button"
        accessibilityLabel="Voltar ao texto"
      />
      <View
        onLayout={(e) => setAltura(e.nativeEvent.layout.height)}
        accessibilityLiveRegion="polite"
        style={[
          estilos.bilhete,
          { left, width: largura, top: lugar.top, opacity: altura === null ? 0 : 1 },
        ]}
      >
        <View
          style={[
            estilos.ponta,
            { left: ponta },
            // Girado 45°, o lado direito e o de baixo do quadrado viram as bordas de baixo do
            // losango; o de cima e o da esquerda, as de cima. Só as de fora têm traço.
            lugar.acima
              ? { bottom: -PONTA / 2, borderRightWidth: 1, borderBottomWidth: 1 }
              : { top: -PONTA / 2, borderTopWidth: 1, borderLeftWidth: 1 },
          ]}
        />
        <View style={[estilos.faixa, { backgroundColor: theme.grifo[cor] }]} />
        <Text style={estilos.rotulo}>Sua nota</Text>
        <ScrollView style={{ maxHeight: base - topo - 3 * ALVO_MINIMO }} bounces={false}>
          <Text style={estilos.nota}>{nota}</Text>
        </ScrollView>
        <Pressable
          onPress={onEditar}
          accessibilityRole="button"
          accessibilityLabel="Editar o grifo e a nota"
          style={({ pressed }) => [estilos.editar, pressed && { opacity: 0.6 }]}
        >
          <Text style={estilos.editarTexto}>Editar</Text>
        </Pressable>
      </View>
    </>
  );
}

const estilos = StyleSheet.create((theme) => ({
  bilhete: {
    position: 'absolute',
    backgroundColor: theme.sup.vegetal.fundo,
    borderWidth: 1,
    borderColor: theme.sup.vegetal.borda,
    paddingTop: theme.esp[4],
    paddingHorizontal: theme.esp[5],
    boxShadow: theme.sup.vegetal.sombra.erguido,
    transform: [{ rotate: giro.plaqueta }],
  },
  ponta: {
    position: 'absolute',
    width: PONTA,
    height: PONTA,
    backgroundColor: theme.sup.vegetal.fundo,
    borderColor: theme.sup.vegetal.borda,
    transform: [{ rotate: '45deg' }],
  },
  faixa: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: theme.esp[1],
  },
  rotulo: {
    ...tipo.kicker,
    color: theme.sup.vegetal.tinta,
  },
  nota: {
    ...tipo.notaALapis,
    color: theme.sup.vegetal.tinta,
  },
  editar: {
    alignSelf: 'flex-end',
    minHeight: ALVO_MINIMO,
    minWidth: ALVO_MINIMO,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  editarTexto: {
    ...tipo.kicker,
    color: theme.sup.vegetal.acento,
  },
}));
