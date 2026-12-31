import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { esquecer, marcar, segurar, voltar } from '../modules/leitor-nativo/src/lugar';

/**
 * Uma folha de mentira: parágrafos correndo em colunas. Aberta, duas colunas por tela, cada uma
 * com `letras` letras; fechada, uma. É o que basta para ver onde o texto cai em cada paginação.
 */
function folhaFalsa() {
  const f = { colunas: 2, letras: 700, largura: 800, scrollLeft: 0, scrollTop: 0 };
  const nos = Array.from({ length: 60 }, (_, n) => ({
    data: n % 7 === 3 ? '  \n ' : 'a'.repeat(150 + ((n * 97) % 400)),
    isConnected: true,
    parentElement: { closest: () => null },
  }));
  type No = (typeof nos)[number];
  const inicio = (no: No) => nos.slice(0, nos.indexOf(no)).reduce((s, x) => s + x.data.length, 0);
  const esquerda = (no: No, i: number) =>
    Math.floor((inicio(no) + i) / f.letras) * (f.largura / f.colunas) - f.scrollLeft;
  const ouvintes: Record<string, () => void> = {};
  const janela: Record<string, unknown> = {
    document: {
      scrollingElement: f,
      documentElement: { style: { cssText: '' } },
      body: {},
      createRange: () => {
        let no: No;
        let i = 0;
        return {
          setStart: (n: No, k: number) => {
            no = n;
            i = k;
          },
          setEnd: () => {},
          getClientRects: () => {
            const left = esquerda(no, i);
            return [{ left, right: left + 5, top: 10, bottom: 30 }];
          },
        };
      },
      createTreeWalker: () => {
        let k = 0;
        return { nextNode: () => nos[k++] ?? null };
      },
    },
    location: { pathname: '/pub/OEBPS/cap%201.xhtml' },
    addEventListener: (nome: string, fn: () => void) => {
      ouvintes[nome] = fn;
    },
  };
  const rodar = (js: string) =>
    new Function(
      'window',
      `with (window) { with ({ get innerWidth() { return window.larguraAgora(); }, innerHeight: 900,
        get scrollX() { return document.scrollingElement.scrollLeft; } }) { return (function () { ${js} })(); } }`
    )(janela);
  janela.larguraAgora = () => f.largura;
  /** A primeira letra à vista, contada do começo do capítulo. */
  const primeira = () => (f.scrollLeft / (f.largura / f.colunas)) * f.letras;
  const naTela = (letra: number) =>
    letra >= primeira() && letra < primeira() + f.letras * f.colunas;
  /** O Readium mantém o número da página, que é outro ponto do texto. */
  const mudar = (colunas: number, letras: number, largura: number) => {
    const numero = f.scrollLeft / f.largura;
    Object.assign(f, { colunas, letras, largura, scrollLeft: numero * largura });
    ouvintes.resize?.();
    vi.advanceTimersByTime(1500);
  };
  return {
    f,
    rodar,
    primeira,
    naTela,
    fechar: () => mudar(1, 780, 430),
    abrir: () => mudar(2, 700, 800),
    rolar: () => ouvintes.scroll?.(),
    /** Os controles aparecem: a largura é a mesma, e a folha recebe o aviso igual. */
    mudarAltura: () => {
      ouvintes.resize?.();
      vi.advanceTimersByTime(1500);
    },
  };
}

const CAP = 'OEBPS/cap%201.xhtml';

describe('o lugar da leitora ao dobrar e abrir (RN-DV.15)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.advanceTimersByTime(1000);
  });
  afterEach(() => vi.useRealTimers());

  function lendoNaPagina(n: number) {
    const folha = folhaFalsa();
    folha.f.scrollLeft = n * 800;
    folha.rodar(marcar(CAP));
    vi.advanceTimersByTime(600);
    return folha;
  }

  it('ao fechar, a primeira letra que ela via continua na tela', () => {
    const folha = lendoNaPagina(5);
    const lia = folha.primeira();
    folha.fechar();
    expect(folha.naTela(lia)).toBe(true);
  });

  it('dobrar e abrir cinco vezes devolve a mesma página, sem escorregar', () => {
    const folha = lendoNaPagina(5);
    const lia = folha.primeira();
    for (let i = 0; i < 5; i++) {
      folha.fechar();
      folha.rodar(marcar(CAP)); // o app marca de novo depois de cada volta
      vi.advanceTimersByTime(600);
      folha.abrir();
      folha.rodar(marcar(CAP));
      vi.advanceTimersByTime(600);
    }
    expect(folha.primeira()).toBe(lia);
  });

  it('virando a página fechada, o lugar passa a ser o novo', () => {
    const folha = lendoNaPagina(5);
    folha.fechar();
    folha.f.scrollLeft += 2 * 430;
    folha.rodar(marcar(CAP));
    vi.advanceTimersByTime(600);
    const lia = folha.primeira();
    folha.abrir();
    expect(folha.naTela(lia)).toBe(true);
  });

  it('uma posição anunciada no meio da dobra não troca o lugar', () => {
    const folha = lendoNaPagina(5);
    const lia = folha.primeira();
    folha.f.largura = 430; // a largura já mudou, o aviso de mudança ainda não chegou
    folha.rodar(marcar(CAP));
    vi.advanceTimersByTime(600);
    folha.fechar();
    expect(folha.naTela(lia)).toBe(true);
  });

  it('virou e abriu os controles em seguida: a página nova não volta para a anterior', () => {
    const folha = lendoNaPagina(5);
    folha.f.scrollLeft += 800;
    folha.rolar();
    folha.rodar(marcar(CAP));
    vi.advanceTimersByTime(100); // ainda não deu tempo de marcar
    const via = folha.primeira();
    folha.mudarAltura();
    expect(folha.primeira()).toBe(via);
    folha.fechar(); // e o lugar novo já vale para a dobra seguinte
    expect(folha.naTela(via)).toBe(true);
  });

  it('esquecido o lugar, mudar a altura não puxa a página até marcar de novo', () => {
    const folha = lendoNaPagina(0);
    folha.rodar(esquecer());
    folha.f.scrollLeft = 5 * 800; // o app levou a leitora ao parágrafo dela
    folha.mudarAltura();
    expect(folha.f.scrollLeft).toBe(5 * 800);
  });

  it('ao abrir, a folha marcada antes de chegar ao lugar se corrige quando assenta', () => {
    const folha = lendoNaPagina(0);
    folha.f.scrollLeft = 5 * 800;
    folha.rolar();
    vi.advanceTimersByTime(700); // nenhum aviso novo do Readium
    const via = folha.primeira();
    folha.fechar();
    expect(folha.naTela(via)).toBe(true);
  });

  it('segurada, a folha não toma por lugar o que a repaginação mostrar', () => {
    const folha = lendoNaPagina(5);
    const lia = folha.primeira();
    folha.rodar(segurar());
    folha.f.scrollLeft = 9 * 800;
    folha.rolar();
    vi.advanceTimersByTime(700);
    expect(folha.rodar(voltar(CAP))).toBe('1');
    vi.advanceTimersByTime(1500);
    expect(folha.primeira()).toBe(lia);
  });

  it('só a folha do capítulo aberto responde', () => {
    const folha = lendoNaPagina(5);
    expect(folha.rodar(voltar(CAP))).toBe('1');
    expect(folha.rodar(voltar('OEBPS/cap%202.xhtml'))).toBe('');
    folha.rodar(marcar('OEBPS/cap%202.xhtml'));
    expect(folha.rodar(voltar(CAP))).toBe('');
  });
});
