import { PaintStyle, Skia, StrokeCap, StrokeJoin } from '@shopify/react-native-skia';
import { Image, PixelRatio } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

type Parte = { d: string; cor: string; traco?: number };

const cache = new Map<string, string>();

/** Como `iconeEmImagem`, com várias partes e cores: imagem pronta, nunca um Canvas no leitor. */
function desenhar(largura: number, altura: number, partes: readonly Parte[]): string | null {
  const chave = JSON.stringify([largura, altura, partes]);
  const pronto = cache.get(chave);
  if (pronto) return pronto;
  const escala = PixelRatio.get();
  const superficie = Skia.Surface.Make(Math.round(largura * escala), Math.round(altura * escala));
  if (!superficie) return null;
  const tela = superficie.getCanvas();
  tela.scale(escala, escala);
  for (const { d, cor, traco } of partes) {
    const caminho = Skia.Path.MakeFromSVGString(d);
    if (!caminho) continue;
    const tinta = Skia.Paint();
    tinta.setAntiAlias(true);
    tinta.setColor(Skia.Color(cor));
    if (traco) {
      tinta.setStyle(PaintStyle.Stroke);
      tinta.setStrokeWidth(traco);
      tinta.setStrokeCap(StrokeCap.Round);
      tinta.setStrokeJoin(StrokeJoin.Round);
    }
    tela.drawPath(caminho, tinta);
  }
  superficie.flush();
  const uri = `data:image/png;base64,${superficie.makeImageSnapshot().encodeToBase64()}`;
  cache.set(chave, uri);
  return uri;
}

function Desenho({
  largura,
  altura,
  partes,
}: {
  largura: number;
  altura: number;
  partes: readonly Parte[];
}) {
  const uri = desenhar(largura, altura, partes);
  return uri ? (
    <Image
      source={{ uri }}
      fadeDuration={0}
      importantForAccessibility="no"
      style={{ width: largura, height: altura }}
    />
  ) : null;
}

export const CANETA = { largura: 42, altura: 99 };

/** Um marca-texto de pé no estojo, com a ponta chanfrada. Decorativo: quem toca é o botão. */
export function MarcaTexto({ cor }: { cor: string }) {
  const { estojo } = useUnistyles().theme.arte;
  return (
    <Desenho
      {...CANETA}
      partes={[
        { d: 'M15 15L27 6v15H15z', cor },
        { d: 'M12 21h18l3 12H9z', cor: estojo.creme },
        { d: 'M9 33h24v66H9z', cor },
        { d: 'M9 33h6v66H9z', cor: estojo.brilho },
        { d: 'M27 33h6v66h-6z', cor: estojo.volume },
        { d: 'M9 51h24v3H9z', cor: estojo.anel },
      ]}
    />
  );
}

const FERRAMENTAS = {
  lapis: 'M9 33l2-9L26 5l7 6-15 19-9 3zM23 9l7 6M11 24l7 6',
  lupa: 'M26 16a10 10 0 1 1-20 0a10 10 0 1 1 20 0zM23 24l9 12M11 14c1-3 3-4 6-4',
  folhas: 'M4 8h16v22H4zM16 14h16v22H16zM8 14h8M8 19h5M20 21h8M20 26h8M20 31h5',
} as const;
export type Ferramenta = keyof typeof FERRAMENTAS;

export function DesenhoDaFerramenta({ qual }: { qual: Ferramenta }) {
  const { creme } = useUnistyles().theme.arte.estojo;
  return (
    <Desenho largura={36} altura={42} partes={[{ d: FERRAMENTAS[qual], cor: creme, traco: 1.5 }]} />
  );
}

const CIRCULO = (x: number, y: number, r: number) =>
  `M${x + r} ${y}a${r} ${r} 0 1 1 ${-2 * r} 0a${r} ${r} 0 1 1 ${2 * r} 0z`;

/** Os quatro gestos, para a ficha "Como usar o estojo". */
export function DesenhoDoGesto({ qual, cor }: { qual: 0 | 1 | 2 | 3; cor: string }) {
  const { grifo } = useUnistyles().theme;
  const traco = 1.5;
  const partes: Parte[][] = [
    [
      { d: CIRCULO(27, 21, 6), cor, traco },
      { d: CIRCULO(27, 21, 12), cor, traco },
    ],
    [
      { d: 'M6 12h42M6 21h42M6 30h21', cor, traco },
      { d: CIRCULO(33, 30, 6), cor, traco },
    ],
    [
      { d: CIRCULO(18, 21, 6), cor, traco },
      { d: CIRCULO(36, 21, 6), cor, traco },
    ],
    [
      { d: 'M9 12h36v18H9z', cor: grifo.ambar },
      { d: CIRCULO(30, 24, 6), cor, traco },
    ],
  ];
  return <Desenho largura={54} altura={42} partes={partes[qual] ?? []} />;
}
