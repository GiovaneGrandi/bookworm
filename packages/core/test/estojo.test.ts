import { describe, expect, it } from 'vitest';
import {
  aparaNota,
  destinoDaTraducao,
  faltaBaixar,
  IDIOMAS_DE_TRADUCAO,
  idiomaDoLivro,
  NOTA_MAX,
  nomeDoIdioma,
  normalizarEstojo,
  umaPalavraSo,
} from '../src';

describe('estojo do leitor', () => {
  it('o dicionário só vale para uma palavra', () => {
    expect(umaPalavraSo('casmurro')).toBe(true);
    expect(umaPalavraSo(' “alcunhando-me,” ')).toBe(true);
    expect(umaPalavraSo('dom casmurro')).toBe(false);
    expect(umaPalavraSo('—')).toBe(false);
    expect(umaPalavraSo('')).toBe(false);
  });

  it('a nota vai até 2.000 caracteres, e em branco não é nota', () => {
    expect(aparaNota('  oi \n')).toBe('oi');
    expect(aparaNota('   ')).toBeNull();
    expect(aparaNota('a'.repeat(NOTA_MAX + 9))).toHaveLength(NOTA_MAX);
  });

  it('lê o idioma do livro, do código curto ao longo', () => {
    expect(idiomaDoLivro(['pt-BR'])).toBe('pt');
    expect(idiomaDoLivro('EN')).toBe('en');
    expect(idiomaDoLivro('por')).toBe('pt');
    expect(idiomaDoLivro(['xx', 'fr'])).toBe('fr');
    expect(idiomaDoLivro(undefined)).toBe('pt');
    expect(idiomaDoLivro([])).toBe('pt');
  });

  it('traduz para o último idioma escolhido, nunca para o do próprio livro', () => {
    expect(destinoDaTraducao('pt', 'it')).toBe('it');
    expect(destinoDaTraducao('en', null)).toBe('pt');
    expect(destinoDaTraducao('pt', null)).toBe('en');
    expect(destinoDaTraducao('en', 'en')).toBe('pt');
    expect(destinoDaTraducao('pt', 'pt')).toBe('en');
  });

  it('diz que idiomas faltam baixar; o inglês já vem no tradutor', () => {
    expect(faltaBaixar('pt', 'it', ['en'])).toEqual(['pt', 'it']);
    expect(faltaBaixar('pt', 'en', [])).toEqual(['pt']);
    expect(faltaBaixar('pt', 'it', ['it', 'pt'])).toEqual([]);
  });

  it('os idiomas têm nome em português, sem repetição', () => {
    expect(IDIOMAS_DE_TRADUCAO).toHaveLength(59);
    expect(new Set(IDIOMAS_DE_TRADUCAO.map((i) => i.codigo)).size).toBe(59);
    expect(nomeDoIdioma('it')).toBe('italiano');
  });

  it('o que está guardado nunca quebra o leitor', () => {
    expect(normalizarEstojo(null)).toEqual({ destino: null, viuGuia: false });
    expect(normalizarEstojo({ destino: 'zz', viuGuia: 1 })).toEqual({
      destino: null,
      viuGuia: false,
    });
    expect(normalizarEstojo({ destino: 'it', viuGuia: true })).toEqual({
      destino: 'it',
      viuGuia: true,
    });
  });
});
