import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import {
  type CoresDoTutor,
  MODO_DO_TUTOR,
  preencherTutor,
  prepararTutor,
  TIRAR_TUTOR,
  TUTOR_NO_PONTO,
} from './tutor';

export type { CoresDoTutor } from './tutor';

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
  rodarNasPaginas(js: string): Promise<string[]>;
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

// ---------------------------------------------------------------------------------------------
// Modo estudo (RN-02.29–RN-02.38): o tutor, uma tira de papel vegetal com a tradução de cada
// frase, pousada logo abaixo dela dentro da própria página do livro. Os trechos abaixo rodam em
// todas as páginas montadas; a tradução vem do aparelho e nunca sai dele (RN-02.37).
// ---------------------------------------------------------------------------------------------

const rodar = async (js: string): Promise<string[]> =>
  (await nativo?.rodarNasPaginas(js).catch(() => [] as string[])) ?? [];

// Rolando, o gesto do app é cancelado assim que o dedo anda (a página reivindica o arrasto), mas
// o dedo continua chegando à página. Então é ela que anota o caminho de cada toque ao soltar, e
// o app lê a anotação: nada aqui disputa o gesto com a rolagem.
const VIGIA = `
  if (!window.__bwVigia) {
    var v = (window.__bwVigia = { n: 0, dy: 0, y0: 0 });
    addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) v.y0 = e.touches[0].clientY;
    }, { capture: true, passive: true });
    addEventListener('touchend', function (e) {
      if (e.touches.length === 0 && e.changedTouches[0]) {
        v.dy = e.changedTouches[0].clientY - v.y0;
        v.n++;
      }
    }, { capture: true, passive: true });
  }`;

const daFolha = (href: string, corpo: string) => `${VIGIA}
  var alvo = ${JSON.stringify(href)}.split('#')[0];
  if (!decodeURIComponent(location.pathname).endsWith(alvo)) return '';
  ${corpo}`;

/** Põe o vigia dos toques nas folhas montadas; repetir é inofensivo. */
export async function vigiarToques(): Promise<void> {
  await rodar(`${VIGIA}
  return '';`);
}

export type BordasDaFolha = { noFim: boolean; noComeco: boolean; toques: number };

/** Onde está a folha do capítulo `href`: no fim, no começo, e quantos toques ela já anotou. */
export async function bordasDaFolha(href: string): Promise<BordasDaFolha | null> {
  const js = daFolha(
    href,
    `var r = document.scrollingElement, fim = r.scrollHeight - innerHeight;
  return JSON.stringify({ noFim: r.scrollTop >= fim - 2, noComeco: r.scrollTop <= 2, toques: window.__bwVigia.n });`
  );
  const achada = (await rodar(js)).find((r) => r.startsWith('{'));
  return achada ? JSON.parse(achada) : null;
}

/** Leva a folha do capítulo `href` ao fim: voltar subindo continua do fim do anterior. */
export async function irAoFimDaFolha(href: string): Promise<void> {
  await rodar(
    daFolha(
      href,
      `scrollTo(0, document.scrollingElement.scrollHeight - innerHeight);
  return '1';`
    )
  );
}

/** O caminho vertical do toque que soltou depois de `toques` (negativo = subiu), ou null. */
export async function caminhoDoToque(href: string, toques: number): Promise<number | null> {
  const js = daFolha(
    href,
    `return window.__bwVigia.n > ${toques} ? String(window.__bwVigia.dy) : '';`
  );
  const achada = (await rodar(js)).find((r) => r !== '');
  return achada === undefined ? null : Number(achada);
}

/** O modo estudo depende do módulo compilado com `rodarNasPaginas` e da tradução no aparelho. */
export const podeEstudar = typeof nativo?.rodarNasPaginas === 'function' && podeTraduzir;

/** Prepara as páginas montadas e devolve as frases que ainda esperam tradução, de todas elas. */
export async function frasesSemTutor(
  de: string,
  dobrado: boolean,
  cores: CoresDoTutor,
  passo: number
): Promise<string[]> {
  const respostas = await rodar(prepararTutor(de, dobrado, cores, passo));
  return respostas.flatMap((r) => {
    try {
      const lista: unknown = JSON.parse(r || '[]');
      return Array.isArray(lista) ? lista.filter((f): f is string => typeof f === 'string') : [];
    } catch {
      return [];
    }
  });
}

export async function pousarTutor(traducoes: Record<string, string>, para: string): Promise<void> {
  if (Object.keys(traducoes).length) await rodar(preencherTutor(traducoes, para));
}

export async function dobrarTutor(dobrado: boolean): Promise<void> {
  await rodar(MODO_DO_TUTOR(dobrado));
}

export async function tirarTutor(): Promise<void> {
  await rodar(TIRAR_TUTOR);
}

/** Abre ou fecha a tira dobrada sob o dedo; diz se havia uma ali. */
export async function alternarTutorNoPonto({ x, y }: Ponto): Promise<boolean> {
  return ((await nativo?.perguntarNoPonto(x, y, TUTOR_NO_PONTO).catch(() => '')) ?? '') === '1';
}
