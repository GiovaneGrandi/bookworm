import { describe, expect, it } from 'vitest';
import {
  ABAS_DO_INDICE,
  contagemDaBusca,
  hrefsComAncora,
  locatorDoLugar,
  ondeFica,
  posicaoNoPassador,
  rotuloDaVolta,
} from '../src/indiceDoLivro';

describe('Leitor · a ficha do livro (busca, sumário, grifos)', () => {
  it('três abas, nesta ordem', () => {
    expect(ABAS_DO_INDICE.map((a) => a.rotulo)).toEqual(['Buscar', 'Sumário', 'Grifos']);
  });

  it('a contagem é só o número de ocorrências', () => {
    const base = { termo: 'porta', achados: 0, buscando: false };
    expect(contagemDaBusca({ ...base, termo: ' p ' })).toBe('');
    expect(contagemDaBusca({ ...base, buscando: true })).toBe('Procurando…');
    expect(contagemDaBusca(base)).toBe('0 ocorrências');
    expect(contagemDaBusca({ ...base, achados: 1 })).toBe('1 ocorrência');
    expect(contagemDaBusca({ ...base, achados: 4 })).toBe('4 ocorrências');
    // Procurando, mostra o que já achou: o número sobe até o fim do livro.
    expect(contagemDaBusca({ ...base, achados: 20, buscando: true })).toBe('20 ocorrências');
  });

  it('o passador conta o achado atual', () => {
    expect(posicaoNoPassador(2, 5)).toBe('3 de 5');
  });

  it('onde fica: o capítulo e a página que se souber', () => {
    expect(ondeFica('III. A denúncia', 5)).toBe('III. A denúncia · p. 5');
    expect(ondeFica(undefined, 5)).toBe('p. 5');
    expect(ondeFica('  Capitu ', null)).toBe('Capitu');
    expect(ondeFica('', null)).toBe('Neste livro');
  });

  it('a tira da volta diz a página em que ela lia', () => {
    expect(rotuloDaVolta(27)).toBe('Você lia na p. 27');
    expect(rotuloDaVolta(null)).toBe('Você lia em outro ponto');
  });

  it('um lugar do índice vira um locator que o leitor sabe abrir', () => {
    expect(locatorDoLugar({ href: 'cap2.xhtml', progression: 0.25 })).toEqual({
      href: 'cap2.xhtml',
      type: 'application/xhtml+xml',
      locations: { progression: 0.25 },
    });
  });

  it('do sumário, só as entradas com âncora, sem repetir, em qualquer nível', () => {
    const toc = [
      { href: 'a.xhtml', title: 'A' },
      { href: 'l.xhtml#c1', title: 'I', children: [{ href: 'l.xhtml#c1a', title: 'Ia' }] },
      { href: 'l.xhtml#c1', title: 'I de novo' },
    ];
    expect(hrefsComAncora(toc)).toEqual(['l.xhtml#c1', 'l.xhtml#c1a']);
  });
});
