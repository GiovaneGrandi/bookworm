import type { AjustesDaMesa } from '@bookworm/core';
import {
  Canvas,
  Circle,
  Group,
  Line,
  LinearGradient,
  Oval,
  RadialGradient,
  Rect,
  RoundedRect,
  vec,
} from '@shopify/react-native-skia';
import { useUnistyles } from 'react-native-unistyles';

// Os Ajustes na mesa: uma placa de baquelite com duas chaves de alavanca, cada uma com a sua
// tirinha de papel a lápis (rodada de 13/12/2026, ideia B). A alavanca para cima é a chave
// ligada: a placa mostra o estado dos dois ajustes. Desenho de 160 × 82.
export const PLACA = { largura: 160, altura: 82 } as const;

const CHAVES = [56, 104] as const;
const EIXO = 36;
/** A alavanca sobe inteira; desligada, desce menos, sem cobrir a tirinha. */
const CURSO = { ligada: 16, desligada: 10 } as const;

export function BwPlacaDeAjustes({ ajustes }: { ajustes: AjustesDaMesa }) {
  const { theme } = useUnistyles();
  const p = theme.arte.placa;
  const ligadas = [ajustes.inicioManual, ajustes.pedirComentario];

  return (
    <Canvas style={{ width: PLACA.largura, height: PLACA.altura }}>
      <Oval x={8} y={18} width={148} height={60}>
        <RadialGradient
          c={vec(82, 48)}
          r={74}
          colors={p.sombra}
          transform={[{ scaleY: 30 / 74 }]}
          origin={vec(82, 48)}
        />
      </Oval>
      <RoundedRect x={18} y={12} width={124} height={56} r={6}>
        <LinearGradient start={vec(18, 12)} end={vec(142, 68)} colors={p.baquelite} />
      </RoundedRect>
      <RoundedRect
        x={18}
        y={12}
        width={124}
        height={56}
        r={6}
        style="stroke"
        strokeWidth={1}
        color={p.aresta}
      />
      <Line p1={vec(24, 15)} p2={vec(136, 15)} strokeWidth={1} color={p.brilho} />
      {[vec(28, 22), vec(132, 58)].map((c) => (
        <Group key={c.x}>
          <Circle c={c} r={3} color={p.parafuso} />
          <Line p1={vec(c.x - 2, c.y)} p2={vec(c.x + 2, c.y)} strokeWidth={0.8} color={p.fenda} />
        </Group>
      ))}
      {CHAVES.map((x, i) => (
        <Group key={x}>
          <Circle c={vec(x, EIXO)} r={9} color={p.base} />
          <Circle c={vec(x, EIXO)} r={6} color={p.poco} />
          <Line
            p1={vec(x, EIXO)}
            p2={vec(x, ligadas[i] ? EIXO - CURSO.ligada : EIXO + CURSO.desligada)}
            strokeWidth={5}
            strokeCap="round"
            color={p.alavanca}
          />
          <Rect x={x - 18} y={51} width={36} height={9} color={p.tira} />
          <Line
            p1={vec(x - 14, 55.5)}
            p2={vec(x + (i === 0 ? 8 : 12), 55.5)}
            strokeWidth={1.2}
            color={p.lapis}
          />
        </Group>
      ))}
    </Canvas>
  );
}
