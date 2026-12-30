import { type ReactNode, useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { FAIXA_DA_DOBRA } from '../janela';
import { useMesaViva } from '../mesaViva';
import type { Tela } from '../navegacao';
import { ALVO_MINIMO } from '../tema/geometria';
import type { NomeSuperficie } from '../tema/superficies';
import { tipo } from '../tema/tipografia';
import { BwBarraDeNavegacao } from './BwBarraDeNavegacao';
import { useTransicaoDaMesa } from './BwTransicaoDaMesa';
import { BwFeltro } from './mesa/BwFeltro';
import { BwMesa } from './mesa/BwMesa';
import { useMetades } from './useMetades';
import { usePousarNaMesa } from './usePousarNaMesa';

type Props = {
  kicker: string;
  titulo: string;
  children?: ReactNode;
  superficie?: NomeSuperficie;
  /** A tela na barra de navegação (RN-DV.11); sem ela, a folha não mostra a barra. */
  navegacao?: Exclude<Tela, 'mesa'>;
  /** Um × no canto que pousa a folha na mesa, para telas abertas de um objeto dela (Ajustes). */
  fechavel?: boolean;
  /**
   * Com o aparelho aberto, a folha entra só pela metade direita, e a mesa continua viva na esquerda
   * (RN-DV.13); no Flip, sobe pela metade de baixo, e os objetos ficam à vista em cima (RN-DV.20).
   * É a mesma tela nos dois jeitos: fechar ou abrir o aparelho não perde nada dela.
   */
  meiaTela?: boolean;
};

const ENTRAR = { duration: 320, easing: Easing.bezier(0.2, 0.75, 0.2, 1) };
/** Em meia tela não há folha encolhendo até o objeto: a mesa já está ao lado. */
const semArte = (fim: () => void) => fim();

/**
 * Uma folha erguida da mesa (RN-DV.2): a folha de papel ocupa a tela, e volta-se à mesa pela
 * barra de navegação (RN-DV.11) ou pelo voltar do sistema.
 */
export function BwFolha({
  kicker,
  titulo,
  children,
  superficie = 'papel',
  navegacao,
  fechavel,
  meiaTela,
}: Props) {
  const { theme } = useUnistyles();
  const { metades, concha, largura, altura } = useMetades();
  const aoLado = Boolean(meiaTela) && metades;
  const embaixo = Boolean(meiaTela) && concha;
  const meia = aoLado || embaixo;
  const pousar = usePousarNaMesa(theme.sup[superficie].fundo, meia ? semArte : undefined);
  const { acesa } = useMesaViva();
  const { chegou } = useTransicaoDaMesa();
  const { top, bottom } = useSafeAreaInsets();

  // A folha entra pela borda só ao chegar com o aparelho aberto, nunca ao abri-lo depois.
  const reduzir = useReducedMotion();
  const entrada = useSharedValue(!meia || reduzir ? 0 : embaixo ? altura / 2 : largura / 2);
  useEffect(() => {
    entrada.value = withTiming(0, ENTRAR);
  }, [entrada]);
  const entrando = useAnimatedStyle(() => ({
    transform: [embaixo ? { translateY: entrada.value } : { translateX: entrada.value }],
  }));
  // Ao lado da mesa a folha fica solta sobre o feltro, longe das bordas e da dobra.
  const margem = aoLado && {
    marginTop: top + theme.esp[3],
    marginBottom: bottom + theme.esp[4],
    marginHorizontal: theme.esp[5],
  };

  return (
    <View onLayout={chegou} style={estilos.feltro}>
      {meia && <BwFeltro acesa={acesa} />}
      {meia && (
        <View style={embaixo ? estilos.mesaInteira : { width: largura / 2 }}>
          <BwMesa aoLado={{ fechar: pousar }} />
        </View>
      )}
      <Animated.View
        key="folha"
        style={[
          estilos.folha(superficie),
          margem || (embaixo ? estilos.metadeDeBaixo : { paddingTop: top }),
          entrando,
        ]}
      >
        <ScrollView
          contentContainerStyle={[
            estilos.miolo,
            embaixo && estilos.mioloEmbaixo,
            { paddingBottom: embaixo ? bottom + 27 : meia || navegacao ? 27 : bottom },
          ]}
        >
          <Text style={estilos.kicker(superficie)}>{kicker}</Text>
          <Text accessibilityRole="header" style={estilos.titulo(superficie)}>
            {titulo}
          </Text>
          {children}
        </ScrollView>
        {(fechavel || meia) && (
          <Pressable
            onPress={pousar}
            accessibilityRole="button"
            accessibilityLabel="Fechar e voltar à mesa"
            style={({ pressed }) => [
              estilos.fechar,
              { top: meia ? theme.esp[3] : top + theme.esp[3] },
              pressed && estilos.pressionado,
            ]}
          >
            <Text style={estilos.fecharTexto(superficie)}>×</Text>
          </Pressable>
        )}
        {navegacao && !meia && <BwBarraDeNavegacao atual={navegacao} onMesa={pousar} />}
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  feltro: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: theme.sup.mesa.fundo,
  },
  mesaInteira: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  // Do pé da faixa livre da dobra (FAIXA_DA_DOBRA) até a borda de baixo.
  metadeDeBaixo: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    bottom: 0,
    marginTop: FAIXA_DA_DOBRA / 2,
  },
  folha: (superficie: NomeSuperficie) => ({
    flex: 1,
    backgroundColor: theme.sup[superficie].fundo,
    boxShadow: theme.sup.mesa.sombra.flutuante,
  }),
  miolo: {
    flexGrow: 1,
    paddingHorizontal: theme.esp[7],
    paddingTop: theme.esp[6],
    gap: theme.esp[3],
  },
  mioloEmbaixo: { paddingHorizontal: theme.esp[6], paddingTop: theme.esp[5] },
  fechar: {
    position: 'absolute',
    right: theme.esp[4],
    minHeight: ALVO_MINIMO,
    minWidth: ALVO_MINIMO,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressionado: { transform: [{ translateY: 2 }] },
  fecharTexto: (superficie: NomeSuperficie) => ({
    ...tipo.marginalia,
    fontSize: 36,
    lineHeight: 36,
    color: theme.sup[superficie].acento,
  }),
  kicker: (superficie: NomeSuperficie) => ({
    ...tipo.kicker,
    color: theme.sup[superficie].acento,
  }),
  titulo: (superficie: NomeSuperficie) => ({
    ...tipo.tituloCapitulo,
    color: theme.sup[superficie].tinta,
  }),
}));
