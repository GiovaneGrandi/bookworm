import { describe, expect, it } from 'vitest';
import {
  alvoDaPagina,
  aoMoverNaConsulta,
  capituloAtual,
  lerPaginaDigitada,
  lugarDaPagina,
  ondeEstaLendo,
  PAGINA_CANONICA_CARACTERES,
  paginaDoLugar,
  saltar,
  sumarioComPaginas,
  trechoDoAchado,
  VIRADAS_PARA_CONTINUAR,
} from '../src';

const P = PAGINA_CANONICA_CARACTERES;
// Capa fora do conteúdo; cap1 com 2 páginas, cap2 com 3 páginas e meia.
const indice = {
  recursos: [
    { href: 'capa.xhtml', inicio: 0, caracteres: 0, incluido: false },
    { href: 'cap1.xhtml', inicio: 0, caracteres: 2 * P, incluido: true },
    { href: 'cap2.xhtml', inicio: 2 * P, caracteres: 3.5 * P, incluido: true },
  ],
  total: 5.5 * P,
};

describe('ir à página', () => {
  it('a página 1 é o começo do primeiro capítulo, pulando a capa', () => {
    expect(lugarDaPagina(indice, 1)).toEqual({ href: 'cap1.xhtml', progression: 0 });
  });

  it('uma página no meio cai no capítulo e na fração certos', () => {
    expect(lugarDaPagina(indice, 2)).toEqual({ href: 'cap1.xhtml', progression: 0.5 });
    expect(lugarDaPagina(indice, 3)).toEqual({ href: 'cap2.xhtml', progression: 0 });
    const quarta = lugarDaPagina(indice, 4);
    expect(quarta?.href).toBe('cap2.xhtml');
    expect(quarta?.progression).toBeCloseTo(1 / 3.5);
  });

  it('ida e volta: o lugar de uma página está nessa página', () => {
    for (let p = 1; p <= 6; p++) {
      const lugar = lugarDaPagina(indice, p);
      expect(lugar && paginaDoLugar(indice, lugar.href, lugar.progression)).toBe(p);
    }
  });

  it('o alvo de "ir à página" fica dentro dela, para a tela aberta já começar nela', () => {
    // A tela que contém o começo exato da página costuma começar no fim da anterior.
    expect(alvoDaPagina(indice, 1)).toEqual({ href: 'cap1.xhtml', progression: 0 });
    for (let p = 2; p <= 6; p++) {
      const alvo = alvoDaPagina(indice, p);
      expect(alvo && paginaDoLugar(indice, alvo.href, alvo.progression)).toBe(p);
      expect(alvo).not.toEqual(lugarDaPagina(indice, p));
    }
    expect(alvoDaPagina(indice, 7)).toBeNull();
  });

  it('fora do livro não há lugar', () => {
    expect(lugarDaPagina(indice, 0)).toBeNull();
    expect(lugarDaPagina(indice, 7)).toBeNull();
    expect(lugarDaPagina({ recursos: [], total: 0 }, 1)).toBeNull();
  });

  it('lê o número digitado, só se ele existir no livro', () => {
    expect(lerPaginaDigitada(' 4 ', 6)).toBe(4);
    expect(lerPaginaDigitada('p. 12', 268)).toBe(12);
    expect(lerPaginaDigitada('', 6)).toBeNull();
    expect(lerPaginaDigitada('0', 6)).toBeNull();
    expect(lerPaginaDigitada('7', 6)).toBeNull();
    expect(lerPaginaDigitada('dois', 6)).toBeNull();
  });
});

describe('página de um lugar', () => {
  it('sem a fração dentro do capítulo, não inventa página', () => {
    expect(paginaDoLugar(indice, 'cap2.xhtml', undefined)).toBeNull();
    expect(paginaDoLugar(indice, 'nao-existe.xhtml', 0.5)).toBeNull();
    expect(paginaDoLugar(indice, '/cap2.xhtml#nota', 0)).toBe(3);
  });
});

describe('sumário', () => {
  const toc = [
    { href: 'cap1.xhtml', title: ' I. Do título ' },
    {
      href: 'cap2.xhtml',
      title: 'Parte II',
      children: [
        { href: 'cap2.xhtml#a', title: 'A denúncia' },
        { href: 'fora.xhtml', title: '' },
      ],
    },
  ];

  it('achata a árvore, guarda o nível e a página de cada entrada', () => {
    expect(sumarioComPaginas(toc, indice)).toEqual([
      { titulo: 'I. Do título', href: 'cap1.xhtml', nivel: 0, pagina: 1, posicao: 0 },
      { titulo: 'Parte II', href: 'cap2.xhtml', nivel: 0, pagina: 3, posicao: 2 * P },
      { titulo: 'A denúncia', href: 'cap2.xhtml#a', nivel: 1, pagina: null, posicao: null },
      { titulo: 'Sem título', href: 'fora.xhtml', nivel: 1, pagina: null, posicao: null },
    ]);
  });

  it('várias entradas no mesmo arquivo: as que apontam para o meio dele ficam sem página', () => {
    // Um livro inteiro num arquivo só, com os capítulos marcados por âncoras.
    const umArquivo = [
      { href: 'livro.xhtml', title: 'O Cortiço' },
      { href: 'livro.xhtml#cap1', title: 'I' },
      { href: 'livro.xhtml#cap2', title: 'II' },
    ];
    const itens = sumarioComPaginas(umArquivo, {
      recursos: [{ href: 'livro.xhtml', inicio: 0, caracteres: 9 * P, incluido: true }],
      total: 9 * P,
    });
    expect(itens.map((i) => i.pagina)).toEqual([1, null, null]);
    expect(itens.map((i) => i.posicao)).toEqual([0, null, null]);
  });

  it('com as âncoras medidas no arquivo, cada capítulo ganha a própria página', () => {
    const umArquivo = [
      { href: 'livro.xhtml', title: 'O Cortiço' },
      { href: 'livro.xhtml#cap1', title: 'I' },
      { href: 'livro.xhtml#cap2', title: 'II' },
    ];
    const ancoras = { 'livro.xhtml#cap1': 100, 'livro.xhtml#cap2': 4 * P };
    const itens = sumarioComPaginas(
      umArquivo,
      {
        recursos: [{ href: 'livro.xhtml', inicio: 0, caracteres: 9 * P, incluido: true }],
        total: 9 * P,
      },
      ancoras
    );
    expect(itens.map((i) => i.posicao)).toEqual([0, 100, 4 * P]);
    expect(itens.map((i) => i.pagina)).toEqual([1, 1, 5]);
    expect(capituloAtual(itens, 4 * P + 10)).toBe(2);
  });

  it('âncora com caracteres codificados no href acha a medida decodificada', () => {
    const umArquivo = [
      { href: 'livro.xhtml', title: 'O Cortiço' },
      { href: 'livro.xhtml#cap%C3%ADtulo2', title: 'II' },
      { href: 'livro.xhtml#mal%E0formado', title: 'III' },
    ];
    const itens = sumarioComPaginas(
      umArquivo,
      {
        recursos: [{ href: 'livro.xhtml', inicio: 0, caracteres: 9 * P, incluido: true }],
        total: 9 * P,
      },
      { 'livro.xhtml#capítulo2': 4 * P, 'livro.xhtml#mal%E0formado': 6 * P }
    );
    expect(itens.map((i) => i.posicao)).toEqual([0, 4 * P, 6 * P]);
  });

  it('o capítulo atual é o último que começa antes da posição', () => {
    const itens = sumarioComPaginas(toc, indice);
    expect(capituloAtual(itens, 10)).toBe(0);
    expect(capituloAtual(itens, 2 * P + 10)).toBe(1);
    expect(capituloAtual(itens, null)).toBe(-1);
    expect(capituloAtual([], 10)).toBe(-1);
  });
});

describe('trecho de um achado', () => {
  it('corta o contexto em palavras inteiras e marca o corte', () => {
    const t = trechoDoAchado(
      {
        before:
          'Ia entrar na sala de visitas, quando ouvi proferir o meu nome e escondi-me atrás da ',
        highlight: 'porta',
        after: '. Estava ali havia um minuto, ou dois, e ninguém dera por mim naquela tarde.',
      },
      30
    );
    expect(t.achado).toBe('porta');
    expect(t.antes.startsWith('…')).toBe(true);
    expect(t.antes.endsWith('atrás da ')).toBe(true);
    expect(t.antes.length).toBeLessThanOrEqual(31);
    expect(t.depois.endsWith('…')).toBe(true);
    expect(t.depois.length).toBeLessThanOrEqual(31);
  });

  it('contexto curto passa inteiro, com os espaços em branco juntados', () => {
    expect(trechoDoAchado({ before: 'a\n  ', highlight: 'porta', after: ' rangeu.' }, 30)).toEqual({
      antes: 'a ',
      achado: 'porta',
      depois: ' rangeu.',
    });
    expect(trechoDoAchado({ highlight: 'x' }, 30)).toEqual({ antes: '', achado: 'x', depois: '' });
  });
});

describe('consultar não move o marcador', () => {
  it('o primeiro salto guarda onde ela lia; os seguintes, não trocam', () => {
    const c1 = saltar(null, 'p27');
    expect(c1).toEqual({ marcador: 'p27', viradas: 0 });
    const c2 = saltar(aoMoverNaConsulta(c1).consulta, 'p5');
    expect(c2).toEqual({ marcador: 'p27', viradas: 0 });
  });

  it('virar páginas a partir do salto é continuar lendo dali', () => {
    let c = saltar(null, 'p27');
    for (let i = 1; i < VIRADAS_PARA_CONTINUAR; i++) {
      const r = aoMoverNaConsulta(c);
      expect(r.continuou).toBe(false);
      c = r.consulta;
    }
    const fim = aoMoverNaConsulta(c);
    expect(fim).toEqual({ consulta: null, continuou: true });
  });

  it('fora de consulta, mover é só ler', () => {
    expect(aoMoverNaConsulta(null)).toEqual({ consulta: null, continuou: false });
  });

  it('numa consulta, ela ainda lê no marcador: a sessão não conta as páginas saltadas', () => {
    expect(ondeEstaLendo(saltar(null, 'p201'), 'p300')).toBe('p201');
    expect(ondeEstaLendo(null, 'p300')).toBe('p300');
  });
});
