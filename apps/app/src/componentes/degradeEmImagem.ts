import { Skia, TileMode } from '@shopify/react-native-skia';

/**
 * Um degradê horizontal virado imagem PNG, desenhado pela Skia na CPU uma vez por lista de cores,
 * para esticar com `resizeMode="stretch"`. Nunca `experimental_backgroundImage`: o degradê nativo
 * da View, aberto no painel de luz por cima da WebView do Readium, derrubava o emulador recém-ligado
 * em toda tentativa (12/12/2026). Pelo mesmo motivo, nunca um Canvas: ver `iconeEmImagem`.
 */
const LARGURA = 256;
const cache = new Map<string, string>();

export function degradeEmImagem(cores: readonly string[]): string | null {
  const chave = cores.join('|');
  const pronto = cache.get(chave);
  if (pronto) return pronto;
  const superficie = Skia.Surface.Make(LARGURA, 1); // CPU, nunca GPU
  if (!superficie) return null;
  const tinta = Skia.Paint();
  tinta.setShader(
    Skia.Shader.MakeLinearGradient(
      { x: 0, y: 0 },
      { x: LARGURA, y: 0 },
      cores.map((cor) => Skia.Color(cor)),
      null,
      TileMode.Clamp
    )
  );
  superficie.getCanvas().drawRect(Skia.XYWHRect(0, 0, LARGURA, 1), tinta);
  superficie.flush();
  const uri = `data:image/png;base64,${superficie.makeImageSnapshot().encodeToBase64()}`;
  cache.set(chave, uri);
  return uri;
}
