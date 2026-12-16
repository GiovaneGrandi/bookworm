import {
  Blur,
  Canvas,
  Group,
  Oval,
  Path,
  RadialGradient,
  Rect,
  vec,
} from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import type { Composicao } from '../../mesa';
import { corDaPoca, rgbaCss } from '../../tema/luz';
import { TROCA_DE_LUZ_MS } from './BwFeltro';

// A luz da luminária acesa (v2): uma penumbra em volta, por baixo do livro aberto, e por cima
// dele o feixe que sai da luminária e a poça de luz, em "screen". Tudo nas coordenadas da
// composição da mesa, que diz onde cai cada um (COMPOSICOES.*.luz).

type Props = { composicao: Composicao; acesa: boolean };

function useAcender(acesa: boolean) {
  const luz = useSharedValue(acesa ? 1 : 0);
  useEffect(() => {
    luz.value = withTiming(acesa ? 1 : 0, { duration: TROCA_DE_LUZ_MS });
  }, [acesa, luz]);
  return useAnimatedStyle(() => ({ opacity: luz.value }));
}

export function BwPenumbra({ composicao, acesa }: Props) {
  const { theme } = useUnistyles();
  const estilo = useAcender(acesa);
  const { folga, penumbra } = composicao.luz;
  const caixa = {
    width: composicao.largura + 2 * folga,
    height: composicao.altura + 2 * folga,
  };
  const centro = vec(folga + penumbra.cx, folga + penumbra.cy);
  return (
    <Animated.View
      pointerEvents="none"
      style={[estilos.penumbra, { left: -folga, top: -folga, ...caixa }, estilo]}
    >
      <Canvas style={estilos.tela}>
        <Rect x={0} y={0} {...caixa}>
          <RadialGradient
            c={centro}
            r={penumbra.rx}
            origin={centro}
            transform={[{ scaleY: penumbra.ry / penumbra.rx }]}
            colors={theme.luz.penumbra.map(([cor]) => cor)}
            positions={theme.luz.penumbra.map(([, p]) => p)}
          />
        </Rect>
      </Canvas>
    </Animated.View>
  );
}

/** Folga da tela de Skia em volta do feixe e da poça, para o desfoque. */
const FOLGA_DO_DESFOQUE = 54;

/**
 * O feixe e a poça na tela de Skia deles. O feixe é uma caixa recortada no polígono do mockup, com
 * o gradiente `ellipse 75% 42% at 52% 48%`; a poça, uma elipse `closest-side`, apagando em 74%.
 */
function desenhoDaLuz({ feixe, poca }: Composicao['luz']) {
  const tela = {
    x: Math.min(feixe.x, poca.x) - FOLGA_DO_DESFOQUE,
    y: Math.min(feixe.y, poca.y) - FOLGA_DO_DESFOQUE,
  };
  const f = { ...feixe, x: feixe.x - tela.x, y: feixe.y - tela.y };
  const p = { ...poca, x: poca.x - tela.x, y: poca.y - tela.y };
  const pt = (fx: number, fy: number) => `${f.x + f.w * fx} ${f.y + f.h * fy}`;
  return {
    tela: {
      left: tela.x,
      top: tela.y,
      width: Math.max(f.x + f.w, p.x + p.w) + FOLGA_DO_DESFOQUE,
      height: Math.max(f.y + f.h, p.y + p.h) + FOLGA_DO_DESFOQUE,
    },
    feixe: f,
    recorteDoFeixe: `M${pt(0.92, 0)} L${pt(1, 0.1)} L${pt(0.42, 1)} L${pt(0, 0.56)} Z`,
    centroDoFeixe: vec(f.x + f.w * 0.52, f.y + f.h * 0.48),
    poca: p,
    centroDaPoca: vec(p.x + p.w / 2, p.y + p.h / 2),
  };
}

type PropsDoFeixe = Props & { temperatura: number };

export function BwFeixe({ composicao, acesa, temperatura }: PropsDoFeixe) {
  const d = useMemo(() => desenhoDaLuz(composicao.luz), [composicao]);
  const estilo = useAcender(acesa);
  const cor = corDaPoca(temperatura);
  const cores = [rgbaCss(cor), rgbaCss({ ...cor, a: 0 })];

  return (
    <Animated.View pointerEvents="none" style={[estilos.feixe, d.tela, estilo]}>
      <Canvas style={estilos.tela}>
        <Group opacity={0.92}>
          <Path path={d.recorteDoFeixe}>
            <RadialGradient
              c={d.centroDoFeixe}
              r={d.feixe.w * 0.75}
              origin={d.centroDoFeixe}
              transform={[{ scaleY: (d.feixe.h * 0.42) / (d.feixe.w * 0.75) }]}
              colors={cores}
              positions={[0, 0.72]}
            />
            <Blur blur={16} />
          </Path>
        </Group>
        <Oval x={d.poca.x} y={d.poca.y} width={d.poca.w} height={d.poca.h}>
          <RadialGradient
            c={d.centroDaPoca}
            r={d.poca.w / 2}
            origin={d.centroDaPoca}
            transform={[{ scaleY: d.poca.h / d.poca.w }]}
            colors={cores}
            positions={[0, 0.74]}
          />
        </Oval>
      </Canvas>
    </Animated.View>
  );
}

/** O lugar da luz no mockup: z-index 8 para a penumbra, 11 para o feixe e a poça. */
export const CAMADA_DA_PENUMBRA = 8;
export const CAMADA_DO_FEIXE = 11;

const estilos = StyleSheet.create({
  penumbra: {
    position: 'absolute',
    zIndex: CAMADA_DA_PENUMBRA,
  },
  feixe: {
    position: 'absolute',
    zIndex: CAMADA_DO_FEIXE,
    mixBlendMode: 'screen',
  },
  tela: { flex: 1 },
});
