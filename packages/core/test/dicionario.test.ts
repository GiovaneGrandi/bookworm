import { describe, expect, it } from 'vitest';
import {
  abrirDicionario,
  type EntradaDoDicionario,
  grafiasPossiveis,
  montarDicionario,
  procurarVerbetes,
} from '../src';

const entradas: EntradaDoDicionario[] = [
  { palavra: 'casmurro', idioma: 'pt', classe: 'adjetivo', sentidos: ['calado', 'teimoso'] },
  { palavra: 'casmurro', idioma: 'pt', classe: 'substantivo', sentidos: ['espécie de tojo'] },
  { palavra: 'alcunhar', idioma: 'pt', classe: 'verbo', sentidos: ['pôr apelido em'] },
  { palavra: 'alcunhando', idioma: 'pt', formaDe: 'alcunhar' },
  { palavra: 'título', idioma: 'pt', classe: 'substantivo', sentidos: ['nome de uma obra'] },
  { palavra: 'farmácia', idioma: 'pt', classe: 'substantivo', sentidos: ['botica'] },
  { palavra: 'meter', idioma: 'pt', classe: 'verbo', sentidos: ['pôr dentro'] },
  { palavra: 'metido', idioma: 'pt', formaDe: 'meter' },
  { palavra: 'pode', idioma: 'pt', formaDe: 'poder' },
  { palavra: 'poder', idioma: 'pt', classe: 'verbo', sentidos: ['ter força para'] },
  { palavra: 'pôde', idioma: 'pt', formaDe: 'poder' },
  { palavra: 'titular', idioma: 'pt', classe: 'verbo', sentidos: ['dar título'] },
  { palavra: 'titulo', idioma: 'pt', formaDe: 'titular' },
  { palavra: 'pôs', idioma: 'pt', formaDe: 'meter' },
  { palavra: 'peep', idioma: 'en', classe: 'verbo', sentidos: ['espiar'] },
  { palavra: 'daisy', idioma: 'en', classe: 'substantivo', sentidos: ['margarida'] },
  { palavra: 'stop', idioma: 'en', classe: 'verbo', sentidos: ['parar'] },
  { palavra: 'make', idioma: 'en', classe: 'verbo', sentidos: ['fazer'] },
  { palavra: 'bank', idioma: 'en', classe: 'substantivo', sentidos: ['margem', 'banco'] },
  { palavra: 'pode', idioma: 'es', classe: 'verbo', sentidos: ['de outro idioma'] },
];
// Verbetes de sobra, para a busca atravessar mais de um bloco.
const comLetras = (i: number) =>
  `zz${String(i)
    .padStart(3, '0')
    .replace(/\d/g, (d) => 'abcdefghij'[Number(d)] ?? '')}`;
const enchimento = Array.from({ length: 900 }, (_, i) => ({
  palavra: comLetras(i),
  idioma: 'pt',
  classe: 'substantivo',
  sentidos: [`sentido ${i}`],
}));

function abrir() {
  const bytes = montarDicionario([...enchimento, ...entradas]);
  return abrirDicionario((inicio, tamanho) => bytes.slice(inicio, inicio + tamanho));
}

describe('dicionário embarcado (RN-02.20)', () => {
  const dic = abrir();

  it('acha o verbete, com todas as classes e acepções', () => {
    expect(procurarVerbetes(dic, 'casmurro', 'pt')).toEqual([
      { palavra: 'casmurro', idioma: 'pt', classe: 'adjetivo', sentidos: ['calado', 'teimoso'] },
      { palavra: 'casmurro', idioma: 'pt', classe: 'substantivo', sentidos: ['espécie de tojo'] },
    ]);
  });

  it('ignora maiúscula, pontuação e aspas em volta', () => {
    expect(procurarVerbetes(dic, '“Casmurro,”', 'pt')[0]?.palavra).toBe('casmurro');
  });

  it('a forma flexionada leva ao verbete de origem, mesmo com pronome', () => {
    expect(procurarVerbetes(dic, 'alcunhando-me', 'pt')[0]?.palavra).toBe('alcunhar');
  });

  it('entende a grafia antiga dos livros em domínio público', () => {
    expect(procurarVerbetes(dic, 'titulo', 'pt')[0]?.palavra).toBe('título');
    expect(procurarVerbetes(dic, 'pharmacia', 'pt')[0]?.palavra).toBe('farmácia');
    expect(procurarVerbetes(dic, 'mettido', 'pt')[0]?.palavra).toBe('meter');
  });

  it('um verbete só com outro acento vem antes da flexão sem acento', () => {
    expect(procurarVerbetes(dic, 'titulo', 'pt').map((v) => v.palavra)).toEqual([
      'título',
      'titular',
    ]);
    expect(procurarVerbetes(dic, 'pôz', 'pt')[0]?.palavra).toBe('meter');
  });

  it('em inglês, acha plural, passado e gerúndio', () => {
    const achada = (p: string) => procurarVerbetes(dic, p, 'en')[0]?.palavra;
    expect(['peeped', 'daisies', 'stopping', 'making', 'banks'].map(achada)).toEqual([
      'peep',
      'daisy',
      'stop',
      'make',
      'bank',
    ]);
  });

  it('procura primeiro no idioma do livro e só depois nos outros', () => {
    expect(procurarVerbetes(dic, 'pode', 'pt').map((v) => v.idioma)).toEqual(['pt']);
    expect(procurarVerbetes(dic, 'pode', 'es').map((v) => v.idioma)).toEqual(['es']);
    expect(procurarVerbetes(dic, 'bank', 'pt')[0]?.sentidos).toEqual(['margem', 'banco']);
  });

  it('não inventa: sem verbete, devolve vazio', () => {
    expect(procurarVerbetes(dic, 'xyzw', 'pt')).toEqual([]);
    expect(procurarVerbetes(dic, '…', 'pt')).toEqual([]);
    expect(procurarVerbetes(dic, 'aaaa', 'pt')).toEqual([]);
  });

  it('acha o primeiro e o último de muitos blocos', () => {
    expect(procurarVerbetes(dic, comLetras(0), 'pt')).toHaveLength(1);
    expect(procurarVerbetes(dic, comLetras(999), 'pt')).toHaveLength(0);
    expect(procurarVerbetes(dic, comLetras(899), 'pt')[0]?.sentidos).toEqual(['sentido 899']);
  });

  it('as grafias possíveis começam pela que está no livro', () => {
    expect(grafiasPossiveis('Dizel-o')[0]).toBe('dizel-o');
    expect(grafiasPossiveis('disse-lh’o')).toContain('disse');
  });
});
