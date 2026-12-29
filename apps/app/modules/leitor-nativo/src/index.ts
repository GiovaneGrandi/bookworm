import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

export type DirecaoDoVolume = 'avancar' | 'voltar';

type Assinatura = { remove(): void };

type Eventos = { onVolume: (e: { direcao: DirecaoDoVolume }) => void };

type LeitorNativo = {
  definirViradaAnimada(animada: boolean): void;
  ouvirVolume(ligado: boolean): void;
  perguntarNoPonto(x: number, y: number, js: string): Promise<string>;
  soltarSelecao(): Promise<void>;
  idiomasBaixados(): Promise<string[]>;
  baixarIdioma(idioma: string): Promise<void>;
  traduzir(texto: string, de: string, para: string): Promise<string>;
  addListener<K extends keyof Eventos>(evento: K, ouvinte: Eventos[K]): Assinatura;
};

// Opcional: no iOS (e em testes) o módulo não existe, e o leitor segue sem estes ajustes.
const nativo =
  Platform.OS === 'android' ? requireOptionalNativeModule<LeitorNativo>('LeitorNativo') : null;

/** A virada do Readium desliza ou passa de uma vez (vale para toque, volume e arrasto curto). */
export function definirViradaAnimada(animada: boolean): void {
  nativo?.definirViradaAnimada(animada);
}

/**
 * Enquanto houver um ouvinte, os botões de volume viram a página em vez de mudar o volume.
 * Devolve a função que solta os botões.
 */
export function ouvirVolume(aoApertar: (direcao: DirecaoDoVolume) => void): () => void {
  if (!nativo) return () => {};
  const assinatura = nativo.addListener('onVolume', (e) => aoApertar(e.direcao));
  nativo.ouvirVolume(true);
  return () => {
    assinatura.remove();
    nativo.ouvirVolume(false);
  };
}

// `data-bw-id` é posto pelo patch do Readium em cada grifo desenhado na página.
const GRIFO_NO_PONTO = `
  var g = document.querySelectorAll('.bw-grifo');
  for (var i = 0; i < g.length; i++) {
    var r = g[i].getBoundingClientRect();
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return g[i].dataset.bwId;
  }
  return '';`;

// Marca a palavra sob o dedo: a seleção que sobra é a que o Readium lê para dar a posição dela.
const PALAVRA_NO_PONTO = `
  var r = document.caretRangeFromPoint(x, y);
  if (!r || r.startContainer.nodeType !== 3) return '';
  var t = r.startContainer.data, a = r.startOffset, b = a, letra = /[\\p{L}\\p{M}'’-]/u;
  while (a > 0 && letra.test(t[a - 1])) a--;
  while (b < t.length && letra.test(t[b])) b++;
  if (a === b) return '';
  r.setStart(r.startContainer, a);
  r.setEnd(r.startContainer, b);
  var c = r.getBoundingClientRect();
  if (x < c.left - 12 || x > c.right + 12 || y < c.top - 12 || y > c.bottom + 12) return '';
  var s = getSelection();
  s.removeAllRanges();
  s.addRange(r);
  return t.slice(a, b);`;

// A distância, em dp, do ponto até o fim da seleção.
const FIM_DA_SELECAO = `
  var s = getSelection();
  return s.rangeCount ? String(s.getRangeAt(0).getBoundingClientRect().bottom - y) : '';`;

type Ponto = { x: number; y: number };

/** O id do grifo sob o dedo, ou "" (ponto em dp, na janela). */
export async function grifoNoPonto({ x, y }: Ponto): Promise<string> {
  return (await nativo?.perguntarNoPonto(x, y, GRIFO_NO_PONTO).catch(() => '')) ?? '';
}

/** Seleciona e devolve a palavra sob o dedo, ou "". */
export async function selecionarPalavraNoPonto({ x, y }: Ponto): Promise<string> {
  return (await nativo?.perguntarNoPonto(x, y, PALAVRA_NO_PONTO).catch(() => '')) ?? '';
}

/** Onde a seleção acaba na tela (dp); `ponto` é qualquer lugar da página. */
export async function fundoDaSelecao(ponto: Ponto): Promise<number | undefined> {
  const d =
    (await nativo?.perguntarNoPonto(ponto.x, ponto.y, FIM_DA_SELECAO).catch(() => '')) ?? '';
  return d ? ponto.y + Number(d) : undefined;
}

export function soltarSelecao(): void {
  nativo?.soltarSelecao().catch(() => {});
}

/** A tradução no aparelho só existe no Android, e só numa versão do app compilada com ela. */
export const podeTraduzir = typeof nativo?.traduzir === 'function';

export async function idiomasBaixados(): Promise<string[]> {
  return (await nativo?.idiomasBaixados()) ?? [];
}

export async function baixarIdioma(idioma: string): Promise<void> {
  await nativo?.baixarIdioma(idioma);
}

export async function traduzir(texto: string, de: string, para: string): Promise<string> {
  return (await nativo?.traduzir(texto, de, para)) ?? '';
}
