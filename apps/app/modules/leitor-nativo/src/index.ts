import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import { esquecer, marcar, segurar, voltar } from './lugar';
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

export type ModoDoArrasto = 'travar' | 'virar' | 'soltar';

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
  ajustarArrasto?(modo: ModoDoArrasto): Promise<void>;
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

// A distância, em dp, do ponto até o meio da seleção, na largura, e até o fim dela, na altura.
const FIM_DA_SELECAO = `
  var s = getSelection();
  if (!s.rangeCount) return '';
  var r = s.getRangeAt(0).getBoundingClientRect();
  return (r.left + r.width / 2 - x) + '|' + (r.bottom - y);`;

type Ponto = { x: number; y: number };

/** O id do grifo sob o dedo, ou "" (ponto em dp, na janela). */
export async function grifoNoPonto({ x, y }: Ponto): Promise<string> {
  return (await nativo?.perguntarNoPonto(x, y, GRIFO_NO_PONTO).catch(() => '')) ?? '';
}

/** Seleciona e devolve a palavra sob o dedo, ou "". */
export async function selecionarPalavraNoPonto({ x, y }: Ponto): Promise<string> {
  return (await nativo?.perguntarNoPonto(x, y, PALAVRA_NO_PONTO).catch(() => '')) ?? '';
}

/** O meio e o fim da seleção na tela (dp); `ponto` é qualquer lugar da página. */
export async function lugarDaSelecao(
  ponto: Ponto
): Promise<{ x: number; fundo: number } | undefined> {
  const d =
    (await nativo?.perguntarNoPonto(ponto.x, ponto.y, FIM_DA_SELECAO).catch(() => '')) ?? '';
  const [dx, dy] = d.split('|').map(Number);
  return d ? { x: ponto.x + (dx ?? 0), fundo: ponto.y + (dy ?? 0) } : undefined;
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
// o dedo continua chegando à página. Então é a folha tocada que mede tudo, no próprio toque: se
// estava na borda quando o dedo pousou (visível, ela já está desenhada; uma folha recém-montada
// diz 0 de 0 e pareceria estar no fim), quanto o dedo andou e se ela rolou. O app só lê.
const VIGIA = `
  if (!window.__bwVigia) {
    var v = (window.__bwVigia = { n: 0, y0: 0, s0: 0, fim: false, comeco: false, rolouEm: 0, toque: null });
    addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      var r = document.scrollingElement;
      v.y0 = e.touches[0].clientY;
      v.s0 = r.scrollTop;
      v.fim = r.scrollTop >= r.scrollHeight - innerHeight - 2;
      v.comeco = r.scrollTop <= 2;
      // Dedo pousado segura a folha: um arrasto durante o deslizamento do anterior somaria as
      // velocidades (a WebView acelera flings seguidos) e dezenas de páginas passariam em segundos.
      // Não passivo de propósito: assim a WebView espera este freio antes de começar o arrasto
      // novo; passivo, ela já somava o fling antes de o freio rodar.
      if (performance.now() - v.rolouEm < 150) r.scrollTo({ top: Math.round(r.scrollTop) + 1, behavior: 'instant' });
    }, { capture: true, passive: false });
    addEventListener('scroll', function () {
      v.rolouEm = performance.now();
    }, { passive: true });
    addEventListener('touchend', function (e) {
      if (e.touches.length !== 0 || !e.changedTouches[0]) return;
      v.n++;
      v.toque = {
        id: location.pathname + '#' + v.n,
        noFim: v.fim,
        noComeco: v.comeco,
        caminho: e.changedTouches[0].clientY - v.y0,
        rolou: Math.abs(document.scrollingElement.scrollTop - v.s0) > 2,
      };
    }, { capture: true, passive: true });
  }`;

/**
 * O que o dedo andando de lado faz na página. `travar`: rolando, não troca de capítulo, só se
 * passa o texto de cima para baixo (RN-02.16h). `virar`: um arrasto longo o bastante vira a página
 * mesmo parando antes de soltar. `soltar` devolve o gesto ao Readium. Repetir é inofensivo.
 */
export async function ajustarArrasto(modo: ModoDoArrasto): Promise<void> {
  await nativo?.ajustarArrasto?.(modo).catch(() => {});
}

/** Põe o vigia dos toques nas folhas montadas; repetir é inofensivo. */
export async function vigiarToques(): Promise<void> {
  await rodar(`${VIGIA}
  return '';`);
}

/** Quantos toques cada folha montada já anotou, pela folha. */
export async function toquesAnotados(): Promise<Record<string, number>> {
  const linhas = await rodar(`${VIGIA}
  return location.pathname + '|' + window.__bwVigia.n;`);
  const contagem: Record<string, number> = {};
  for (const linha of linhas) {
    const corte = linha.lastIndexOf('|');
    if (corte > 0) contagem[linha.slice(0, corte)] = Number(linha.slice(corte + 1));
  }
  return contagem;
}

export type ToqueNaFolha = {
  /** Folha e número do toque: dois toques seguidos podem ler a mesma anotação. */
  id: string;
  noFim: boolean;
  noComeco: boolean;
  caminho: number;
  rolou: boolean;
};

/** O toque que alguma folha anotou depois da contagem `antes`, ou null se nenhuma anotou. */
export async function toqueNovo(antes: Record<string, number>): Promise<ToqueNaFolha | null> {
  // O vigia já foi posto por `toquesAnotados`: folha sem ele não tem toque anotado.
  const js = `if (!window.__bwVigia) return '';
  var antes = ${JSON.stringify(antes)}[location.pathname] || 0;
  return window.__bwVigia.n > antes && window.__bwVigia.toque ? JSON.stringify(window.__bwVigia.toque) : '';`;
  const achado = (await rodar(js)).find((r) => r.startsWith('{'));
  return achado ? JSON.parse(achado) : null;
}

/** Leva a folha do capítulo `href` ao fim: voltar subindo continua do fim do anterior. */
export async function irAoFimDaFolha(href: string): Promise<void> {
  const alvo = JSON.stringify(href.split('#')[0]);
  await rodar(`if (!decodeURIComponent(location.pathname).endsWith(${alvo})) return '';
  scrollTo(0, document.scrollingElement.scrollHeight - innerHeight);
  return '1';`);
}

/** Guarda, na folha do capítulo `href`, a primeira letra que a leitora vê (ver `lugar.ts`). */
export async function marcarLugar(href: string): Promise<void> {
  const vez = ++vezDoLugar;
  // Ao abrir o livro, o aviso de posição chega antes de a folha existir: insiste até ela responder.
  for (let i = 0; i < 12 && vez === vezDoLugar; i++) {
    if ((await rodar(marcar(href))).includes('1')) return;
    await new Promise((r) => setTimeout(r, 400));
  }
}
let vezDoLugar = 0;

/** Um ajuste do texto está para repaginar: as folhas guardam a letra que já tinham. */
export async function segurarLugar(): Promise<void> {
  await rodar(segurar());
}

/** Esquece a letra guardada em todas as folhas, até o próximo `marcarLugar`. */
export async function esquecerLugar(): Promise<void> {
  vezDoLugar++;
  await rodar(esquecer());
}

/** Volta à página dessa letra depois de repaginar. Falso se não há lugar guardado ali. */
export async function voltarAoLugar(href: string): Promise<boolean> {
  return (await rodar(voltar(href))).includes('1');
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
