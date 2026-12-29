import { describe, expect, it } from 'vitest';
import {
  aTraduzir,
  cortesDoTutor,
  ESTUDO_PADRAO,
  estudoDaObra,
  explicarSemEstudo,
  mudarEstudo,
  normalizarEstudos,
  outraOrigem,
  parDoEstudo,
  passoDoTutor,
} from '../src';

describe('modo estudo — preferência por obra (RN-02.29)', () => {
  it('obra nunca tocada vem desligada, com o tutor visível e sem correção de idioma', () => {
    expect(estudoDaObra({}, 'obra-1')).toEqual(ESTUDO_PADRAO);
    expect(ESTUDO_PADRAO).toEqual({
      ligado: false,
      tutor: 'visivel',
      origem: null,
      frequencia: 'frase',
    });
  });

  it('ligar numa obra não muda as outras', () => {
    const estudos = mudarEstudo({}, 'a', { ligado: true });
    expect(estudoDaObra(estudos, 'a').ligado).toBe(true);
    expect(estudoDaObra(estudos, 'b').ligado).toBe(false);
  });

  it('mudar devolve um registro novo e guarda o resto do que já havia', () => {
    const antes = mudarEstudo({}, 'a', { ligado: true });
    const depois = mudarEstudo(antes, 'a', { tutor: 'dobrado' });
    expect(antes).not.toBe(depois);
    expect(estudoDaObra(antes, 'a').tutor).toBe('visivel');
    expect(estudoDaObra(depois, 'a')).toMatchObject({
      ligado: true,
      tutor: 'dobrado',
      origem: null,
    });
  });

  it('o que vem do banco é saneado: lixo vira padrão, campos válidos ficam', () => {
    const lido = normalizarEstudos({
      a: { ligado: true, tutor: 'dobrado', origem: 'en' },
      b: { ligado: 'sim', tutor: 'invisivel', origem: 42 },
      c: 'qualquer coisa',
    });
    expect(lido.a).toEqual({ ligado: true, tutor: 'dobrado', origem: 'en', frequencia: 'frase' });
    expect(lido.b).toEqual(ESTUDO_PADRAO);
    expect(lido.c).toEqual(ESTUDO_PADRAO);
    expect(normalizarEstudos(null)).toEqual({});
    expect(normalizarEstudos([1, 2])).toEqual({});
  });

  it('origem corrigida fora dos idiomas do estudo é descartada', () => {
    expect(normalizarEstudos({ a: { ligado: true, origem: 'xx' } }).a?.origem).toBeNull();
  });
});

describe('modo estudo — par de idiomas (RN-02.30, RN-02.31)', () => {
  it('livro em inglês num app em português traduz de inglês para português', () => {
    expect(parDoEstudo({ formato: 'epub', idiomaDoLivro: 'en', origemCorrigida: null })).toEqual({
      disponivel: true,
      de: 'en',
      para: 'pt',
    });
  });

  it('PDF nunca tem modo estudo', () => {
    expect(parDoEstudo({ formato: 'pdf', idiomaDoLivro: 'en', origemCorrigida: null })).toEqual({
      disponivel: false,
      motivo: 'pdf',
    });
  });

  it('livro no mesmo idioma do app não tem o que traduzir', () => {
    expect(parDoEstudo({ formato: 'epub', idiomaDoLivro: 'pt', origemCorrigida: null })).toEqual({
      disponivel: false,
      motivo: 'mesmoIdioma',
    });
  });

  it('a correção manual vale mais que o idioma declarado no EPUB', () => {
    expect(parDoEstudo({ formato: 'epub', idiomaDoLivro: 'pt', origemCorrigida: 'en' })).toEqual({
      disponivel: true,
      de: 'en',
      para: 'pt',
    });
  });

  it('idioma fora do par inglês ↔ português fica de fora nesta versão', () => {
    expect(parDoEstudo({ formato: 'epub', idiomaDoLivro: 'it', origemCorrigida: null })).toEqual({
      disponivel: false,
      motivo: 'parNaoSuportado',
    });
  });

  it('com o app em inglês, o livro em português é estudado ao contrário', () => {
    expect(
      parDoEstudo({
        formato: 'epub',
        idiomaDoLivro: 'pt',
        origemCorrigida: null,
        idiomaDoApp: 'en',
      })
    ).toEqual({ disponivel: true, de: 'pt', para: 'en' });
  });

  it('corrigir alterna entre os idiomas do estudo', () => {
    expect(outraOrigem('en')).toBe('pt');
    expect(outraOrigem('pt')).toBe('en');
    expect(outraOrigem('it')).toBe('en');
  });

  it('cada motivo tem uma explicação escrita para a chave desabilitada', () => {
    expect(explicarSemEstudo('pdf')).toMatch(/PDF/);
    expect(explicarSemEstudo('mesmoIdioma')).toMatch(/idioma/);
    expect(explicarSemEstudo('parNaoSuportado')).toMatch(/inglês/);
  });
});

describe('modo estudo — o que falta traduzir (RN-02.36)', () => {
  it('só frases novas, sem repetir, sem vazias, sem as que já têm tradução', () => {
    const feitas = new Map([['It is a truth.', 'É uma verdade.']]);
    expect(
      aTraduzir(
        ['It is a truth.', '  ', 'Mr. Bennet replied.', 'Mr. Bennet replied.', '“Yes.”'],
        feitas
      )
    ).toEqual(['Mr. Bennet replied.', '“Yes.”']);
  });

  it('frase sem nenhuma letra (só pontuação ou número de página) não vai ao tradutor', () => {
    expect(aTraduzir(['***', '42', '—', 'Chapter I'], new Map())).toEqual(['Chapter I']);
  });
});

describe('modo estudo — frequência do tutor', () => {
  it('a frequência salva é lida; valor estranho volta para cada frase', () => {
    const lido = normalizarEstudos({ a: { frequencia: 'paragrafo' }, b: { frequencia: 'linha' } });
    expect(lido.a?.frequencia).toBe('paragrafo');
    expect(lido.b?.frequencia).toBe('frase');
  });

  it('cada frequência tem um passo em frases; o parágrafo inteiro é passo 0', () => {
    expect(passoDoTutor('frase')).toBe(1);
    expect(passoDoTutor('duasFrases')).toBe(2);
    expect(passoDoTutor('tresFrases')).toBe(3);
    expect(passoDoTutor('paragrafo')).toBe(0);
  });

  it('uma tira depois de cada frase', () => {
    expect(cortesDoTutor(4, 1)).toEqual([0, 1, 2, 3]);
  });

  it('a cada duas frases, e a sobra do parágrafo também ganha tira', () => {
    expect(cortesDoTutor(5, 2)).toEqual([1, 3, 4]);
    expect(cortesDoTutor(4, 2)).toEqual([1, 3]);
  });

  it('a cada três frases; parágrafo curto ganha uma tira só', () => {
    expect(cortesDoTutor(7, 3)).toEqual([2, 5, 6]);
    expect(cortesDoTutor(2, 3)).toEqual([1]);
  });

  it('por parágrafo, uma tira no fim dele', () => {
    expect(cortesDoTutor(6, 0)).toEqual([5]);
    expect(cortesDoTutor(0, 0)).toEqual([]);
  });
});
