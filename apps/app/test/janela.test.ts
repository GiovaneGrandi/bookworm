import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cabecaDaBandeja } from '../src/bandeja';
import { topoDaEstante } from '../src/estante';
import {
  arranjoDoLeitor,
  capasPorMetade,
  composicaoDaJanela,
  duasMetades,
  estanteAlta,
  FAIXA_DA_DOBRA,
  ladoOposto,
} from '../src/janela';
import { COMPOSICOES, encaixarComposicao, textosDaBiblioteca } from '../src/mesa';

const ABERTO = { largura: 1024, altura: 768 };
const FECHADO = { largura: 480, altura: 768 };
const MEIA = { largura: 512, altura: 768 };
const CELULAR = { largura: 390, altura: 844 };

describe('RN-DV.15 · quem decide o arranjo é a janela', () => {
  it('duas metades com 840 dp ou mais de largura e a janela deitada', () => {
    expect(duasMetades(ABERTO)).toBe(true);
    expect(duasMetades({ largura: 840, altura: 600 })).toBe(true);
    expect(duasMetades({ largura: 839, altura: 600 })).toBe(false);
  });

  it('fechado, girado em pé e no celular, uma folha só', () => {
    expect(duasMetades(FECHADO)).toBe(false);
    expect(duasMetades({ largura: 900, altura: 1200 })).toBe(false);
    expect(duasMetades(CELULAR)).toBe(false);
  });

  it('a mesa: na dobra aberto, compacta no 10:16 e em meia tela, a prancha no celular', () => {
    expect(composicaoDaJanela(ABERTO)).toBe('dobra');
    expect(composicaoDaJanela(FECHADO)).toBe('compacta');
    expect(composicaoDaJanela(MEIA)).toBe('compacta');
    expect(composicaoDaJanela({ largura: 768, altura: 1024 })).toBe('compacta');
    expect(composicaoDaJanela(CELULAR)).toBe('prancha');
    expect(composicaoDaJanela({ largura: 360, altura: 640 })).toBe('prancha');
  });
});

describe('RN-DV.12 · aberto, o livro fica sobre a dobra', () => {
  const { dobra } = COMPOSICOES;
  const largura = (o: { left: number; largura: number }) => [o.left, o.left + o.largura] as const;

  it('a lombada cai no meio da janela', () => {
    const { escala, x } = encaixarComposicao(ABERTO, { topo: 24, baixo: 24 }, dobra);
    const lombada = x + (dobra.livro.left + dobra.livro.largura / 2) * escala;
    expect(lombada).toBeCloseTo(512, 1);
    expect(dobra.livro.rotacao).toBe('0deg');
  });

  it('dois objetos em cada metade, e nenhum na faixa central de 24 dp', () => {
    const meio = dobra.largura / 2;
    const { jardim, desempenho, biblioteca, bandeja } = dobra;
    for (const o of [jardim, desempenho]) {
      expect(largura(o)[1]).toBeLessThanOrEqual(meio - FAIXA_DA_DOBRA / 2);
    }
    for (const o of [biblioteca, bandeja]) {
      expect(largura(o)[0]).toBeGreaterThanOrEqual(meio + FAIXA_DA_DOBRA / 2);
    }
  });

  it('as capas vizinhas aparecem inteiras, sem encostar no livro', () => {
    const { anterior, proximo, livro } = dobra;
    expect(anterior.left).toBeGreaterThanOrEqual(0);
    expect(largura(anterior)[1]).toBeLessThan(livro.left);
    expect(proximo.left).toBeGreaterThan(largura(livro)[1]);
    expect(largura(proximo)[1]).toBeLessThanOrEqual(dobra.largura);
  });
});

describe('RN-DV.16 · fechado e em meia tela, a composição compacta', () => {
  const { compacta } = COMPOSICOES;

  it('o livro usa quase toda a largura, e os quatro objetos ficam numa fileira só', () => {
    expect(compacta.livro.largura / compacta.largura).toBeGreaterThan(0.8);
    const { jardim, desempenho, biblioteca, bandeja } = compacta;
    const fileira = [jardim, desempenho, biblioteca, bandeja];
    const baseDoLivro = compacta.livro.top + compacta.livro.altura;
    for (const o of fileira) expect(o.top).toBeGreaterThan(baseDoLivro);
    for (let i = 1; i < fileira.length; i++) {
      const [antes, depois] = [fileira[i - 1], fileira[i]];
      if (antes && depois) expect(depois.left).toBeGreaterThanOrEqual(antes.left + antes.largura);
    }
  });

  it('na tela de 480 × 768 e na metade de 512, quase não encolhe', () => {
    for (const janela of [FECHADO, MEIA]) {
      const { escala } = encaixarComposicao(janela, { topo: 24, baixo: 24 }, compacta);
      expect(escala).toBeGreaterThan(0.95);
    }
  });

  it('a etiqueta da Biblioteca perde o total, que o leitor de tela continua ouvindo', () => {
    const c = { lendo: 2, em_pausa: 1, quero_ler: 3, total: 6 };
    expect(textosDaBiblioteca(c, true)).toEqual({
      etiqueta: 'Biblioteca',
      rotulo: 'Biblioteca: 2 lendo, 1 em pausa, 3 quero ler',
    });
  });
});

describe('RN-DV.14 e RN-DV.25 · o leitor aberto', () => {
  const p = { paginasAbertas: 'duas', rolagem: false } as const;

  it('duas páginas no EPUB; uma, por escolha ou rolando; folha só fora das metades', () => {
    expect(arranjoDoLeitor(ABERTO, p, true)).toBe('duas_paginas');
    expect(arranjoDoLeitor(ABERTO, { ...p, paginasAbertas: 'uma' }, true)).toBe('uma_pagina');
    expect(arranjoDoLeitor(ABERTO, { ...p, rolagem: true }, true)).toBe('uma_pagina');
    expect(arranjoDoLeitor(FECHADO, p, true)).toBe('folha');
  });

  it('o PDF ocupa a tela toda: o navegador dele não põe duas páginas lado a lado', () => {
    expect(arranjoDoLeitor(ABERTO, p, false)).toBe('folha_larga');
  });

  it('o que se abre sobre uma palavra pousa na página oposta', () => {
    expect(ladoOposto(200, 1024)).toBe('direita');
    expect(ladoOposto(800, 1024)).toBe('esquerda');
    expect(ladoOposto(undefined, 1024)).toBe('direita');
  });
});

describe('RN-DV.13 · Importar e Ajustes em meia tela', () => {
  it('as duas telas pedem meia tela à folha; a barra some quando a mesa está à vista', () => {
    const ler = (a: string) => readFileSync(join(__dirname, '..', a), 'utf-8');
    expect(ler('app/bandeja.tsx')).toMatch(/<BwFolha[^>]*meiaTela/);
    expect(ler('app/ajustes.tsx')).toMatch(/<BwFolha[^>]*meiaTela/);
    expect(ler('src/componentes/BwFolha.tsx')).toMatch(/navegacao && !meia && </);
  });
});

describe('defeitos que só apareceram no aparelho aberto', () => {
  const fonte = (c: string) => readFileSync(join(__dirname, '..', 'src', 'componentes', c), 'utf8');

  // A Skia não refaz o desenho quando a escala muda com o Canvas montado: o livro ficava cortado.
  it.each([
    'mesa/BwLivroAberto.tsx',
    'mesa/BwBandejaDeArame.tsx',
    'mesa/BwTresLombadas.tsx',
    'estante/BwJiboia.tsx',
  ])('%s remonta o desenho ao trocar de escala', (c) => {
    expect(fonte(c)).toMatch(/<Canvas\s+key=\{escala\}/);
  });

  it('a sombra da dobra deixa passar o toque no meio do livro', () => {
    expect(fonte('BwDobraDaPagina.tsx')).toMatch(/<View\s+pointerEvents="none"/);
  });

  it('a camada que afunda no objeto da mesa é fixa: criá-la ao toque derrubava a meia tela', () => {
    expect(fonte('BwObjetoMesa.tsx')).toMatch(/collapsable=\{false\} style=\{pressed/);
  });
});

describe('RN-DV.14 · estante, ficha e fim da sessão nas duas metades', () => {
  const ler = (c: string) => readFileSync(join(__dirname, '..', c), 'utf8');

  it('cada metade da estante tem quatro capas, e o fichário abre na direita', () => {
    expect(capasPorMetade(ABERTO)).toBe(4);
    expect(ler('src/componentes/estante/BwFichario.tsx')).toMatch(/naDireita: \{ left: '50%' \}/);
  });

  it('as quatro abas da ficha se dividem entre as folhas, sem repetir nem faltar', () => {
    const bloco = ler('app/info/[id].tsx').match(/ABAS_DAS_METADES = \[([\s\S]*?)\] as const/)?.[1];
    const abas = [...(bloco ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1]);
    expect(abas.sort()).toEqual(['ficha', 'grifos', 'impressoes', 'leituras']);
  });
});

describe('o que faltava para as telas do Ultra seguirem o protótipo', () => {
  const ler = (c: string) => readFileSync(join(__dirname, '..', c), 'utf8');
  const ULTRA = { largura: 864, altura: 960, dobraVertical: true };

  it('a estante alta é a das duas metades em pé; o passaporte e o celular ficam como estão', () => {
    expect(estanteAlta(ULTRA)).toBe(true);
    expect(estanteAlta({ ...ULTRA, altura: 864 })).toBe(true);
    expect(estanteAlta(ABERTO)).toBe(false);
    expect(estanteAlta(CELULAR)).toBe(false);
  });

  it('o alto da estante conta os livros só quando ela está inteira', () => {
    expect(topoDaEstante(11, true)).toBe('toda a estante · 11 livros');
    expect(topoDaEstante(1, true)).toBe('toda a estante · 1 livro');
    expect(topoDaEstante(3, false)).toBeNull();
    expect(topoDaEstante(0, true)).toBeNull();
  });

  it('aberta, a bandeja troca o convite pelo livro que chegou', () => {
    const recebida = { tipo: 'importada', titulo: 'Iracema', formato: 'epub' } as const;
    const convite = { kicker: 'Bandeja de entrada', titulo: 'Pôr um livro na mesa' };
    expect(cabecaDaBandeja(null, true)).toEqual(convite);
    expect(cabecaDaBandeja(recebida, true)).toEqual({
      kicker: 'Chegou agora · EPUB',
      titulo: 'Iracema',
    });
    expect(cabecaDaBandeja(recebida, false)).toEqual(convite);
    expect(cabecaDaBandeja({ tipo: 'recusada' }, true)).toEqual(convite);
    expect(ler('app/bandeja.tsx')).toMatch(/\{!\(meiaTela && resultado\) && /);
  });

  it('o fim da sessão diz o trecho lido, com as páginas em que ela começou e parou', () => {
    expect(ler('src/componentes/sessao/BwCartaoDaSessao.tsx')).toMatch(
      /trechoLido\(cartao\.inicio, cartao\.fim\)/
    );
  });
});

describe('RN-DV.17 e RN-DV.18 · o Fold 8 Ultra, quase quadrado e em pé', () => {
  const ULTRA = { largura: 864, altura: 960, dobraVertical: true };
  const EMULADOR = { largura: 864, altura: 864, dobraVertical: true };
  const GIRADO = { largura: 960, altura: 864, dobraVertical: false };
  const p = { paginasAbertas: 'duas', rolagem: false } as const;

  it('a dobra vertical no meio abre as duas metades; sem ela, uma folha só', () => {
    expect(duasMetades(ULTRA)).toBe(true);
    expect(duasMetades(EMULADOR)).toBe(true);
    expect(duasMetades({ ...ULTRA, dobraVertical: false })).toBe(false);
  });

  it('a dobra não basta numa janela estreita ou comprida', () => {
    expect(duasMetades({ largura: 432, altura: 480, dobraVertical: true })).toBe(false);
    expect(duasMetades({ largura: 864, altura: 1300, dobraVertical: true })).toBe(false);
  });

  it('a mesa alta em pé, a do passaporte girado, e a do celular fechado e em meia tela', () => {
    expect(composicaoDaJanela(ULTRA)).toBe('dobraAlta');
    expect(composicaoDaJanela(EMULADOR)).toBe('dobraAlta');
    expect(composicaoDaJanela(GIRADO)).toBe('dobra');
    expect(composicaoDaJanela({ largura: 432, altura: 1008 })).toBe('prancha');
    expect(composicaoDaJanela({ largura: 432, altura: 960 })).toBe('prancha');
  });

  it('o leitor em duas páginas, e três capas por metade na estante', () => {
    expect(arranjoDoLeitor(ULTRA, p, true)).toBe('duas_paginas');
    expect(capasPorMetade(ULTRA)).toBe(3);
    expect(capasPorMetade(GIRADO)).toBe(4);
  });

  it('o Readium aceita duas colunas desde a mesma largura em que o app as pede', () => {
    const gradle = readFileSync(
      join(__dirname, '../modules/leitor-nativo/android/build.gradle'),
      'utf8'
    );
    const em = Number(gradle.match(/, '\(min-width:(\d+)em\)'\)/)?.[1]);
    const noLimite = { largura: em * 16, altura: em * 16, dobraVertical: true };
    expect(duasMetades(noLimite)).toBe(true);
    expect(duasMetades({ ...noLimite, largura: em * 16 - 1 })).toBe(false);
  });

  it('a lombada cai na dobra, e a mesa usa quase toda a largura', () => {
    const { dobraAlta } = COMPOSICOES;
    const { escala, x } = encaixarComposicao(ULTRA, { topo: 24, baixo: 24 }, dobraAlta);
    expect(x + (dobraAlta.livro.left + dobraAlta.livro.largura / 2) * escala).toBeCloseTo(432, 1);
    expect(escala).toBeGreaterThan(0.97);
  });

  it('os objetos ficam abaixo do livro, dois em cada metade, fora da faixa da dobra', () => {
    const { livro, jardim, desempenho, biblioteca, bandeja, largura } = COMPOSICOES.dobraAlta;
    for (const o of [jardim, desempenho, biblioteca, bandeja]) {
      expect(o.top).toBeGreaterThan(livro.top + livro.altura);
      expect(o.left).toBeGreaterThanOrEqual(0);
      expect(o.left + o.largura).toBeLessThanOrEqual(largura);
    }
    for (const o of [jardim, desempenho]) {
      expect(o.left + o.largura).toBeLessThanOrEqual((largura - FAIXA_DA_DOBRA) / 2);
    }
    for (const o of [biblioteca, bandeja]) {
      expect(o.left).toBeGreaterThanOrEqual((largura + FAIXA_DA_DOBRA) / 2);
    }
  });

  it('as capas vizinhas aparecem cortadas nas bordas laterais', () => {
    const { anterior, proximo, largura } = COMPOSICOES.dobraAlta;
    expect(anterior.left).toBeLessThan(0);
    expect(anterior.left + anterior.largura).toBeGreaterThan(48);
    expect(proximo.left + proximo.largura).toBeGreaterThan(largura);
    expect(largura - proximo.left).toBeGreaterThan(48);
  });
});
