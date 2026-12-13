import { describe, expect, it } from 'vitest';
import {
  ABAS_DO_INDICE,
  contagemDaBusca,
  locatorDoLugar,
  ondeFica,
  posicaoNoPassador,
  rotuloDaVolta,
} from '../src/indiceDoLivro';

describe('Leitor · a ficha do livro (busca, sumário, grifos)', () => {
  it('três abas, nesta ordem', () => {
    expect(ABAS_DO_INDICE.map((a) => a.rotulo)).toEqual(['Buscar', 'Sumário', 'Grifos']);
  });

  it('a contagem diz o que está acontecendo com a busca', () => {
    const base = { termo: 'porta', achados: 0, temMais: false, buscando: false };
    expect(contagemDaBusca({ ...base, termo: ' p ' })).toBe('Digite ao menos duas letras');
    expect(contagemDaBusca({ ...base, buscando: true })).toBe('Procurando no livro…');
    expect(contagemDaBusca(base)).toBe('Nada encontrado');
    expect(contagemDaBusca({ ...base, achados: 1 })).toBe('1 ocorrência');
    expect(contagemDaBusca({ ...base, achados: 4 })).toBe('4 ocorrências, na ordem do livro');
    expect(contagemDaBusca({ ...base, achados: 20, temMais: true })).toBe(
      '20 ocorrências até aqui, e o livro continua'
    );
  });

  it('o passador conta o achado atual, e avisa quando ainda há mais por carregar', () => {
    expect(posicaoNoPassador(2, 5, false)).toBe('3 de 5');
    expect(posicaoNoPassador(0, 20, true)).toBe('1 de 20+');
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
});
