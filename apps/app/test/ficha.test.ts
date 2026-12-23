import type { FichaDoArquivo } from '@bookworm/core';
import { describe, expect, it } from 'vitest';
import {
  assinaturaDaResenha,
  assuntoLegivel,
  botaoDeLer,
  dadosDoArquivo,
  dataDoArquivo,
  extensaoDaObra,
  puxarFio,
  textosDaCarta,
} from '../src/ficha';

const obra = {
  formato: 'epub' as const,
  idioma: 'pt-BR',
  totalCaracteres: 397_304,
  tamanho: 420_000,
  nomeArquivo: 'dom-casmurro.epub',
};
const vazia: FichaDoArquivo = {
  sinopse: null,
  assuntos: [],
  serie: null,
  traducao: null,
  ilustracao: null,
  editora: null,
  isbn: null,
  direitos: null,
  origem: null,
  data: null,
};

describe('Info · o que veio no arquivo', () => {
  it('só mostra o que veio: sem ficha, resta o arquivo', () => {
    expect(dadosDoArquivo(null, obra).map((d) => d.rotulo)).toEqual(['Arquivo']);
    expect(dadosDoArquivo(vazia, obra).map((d) => d.rotulo)).toEqual(['Arquivo']);
  });

  it('a data do arquivo avisa que não é a da obra', () => {
    const data = dadosDoArquivo({ ...vazia, data: '2017-10-15' }, obra)[0];
    expect(data).toEqual({
      rotulo: 'Data no arquivo',
      valor: '15 out 2017',
      nota: 'é desta edição digital, não da obra',
    });
  });

  it('lê a data inteira, só o mês, só o ano, com hora ou fora do padrão', () => {
    expect(dataDoArquivo('2024-03')).toBe('mar 2024');
    expect(dataDoArquivo('2024')).toBe('2024');
    expect(dataDoArquivo('2024-03-05T10:00:00Z')).toBe('5 mar 2024');
    expect(dataDoArquivo('março de 2024')).toBe('março de 2024');
  });

  it('série, direitos e origem em português', () => {
    const dados = dadosDoArquivo(
      {
        ...vazia,
        serie: { nome: 'Marés', volume: '2' },
        direitos: 'Public domain in the USA.',
        origem: 'https://www.gutenberg.org/files/55752/x.htm',
      },
      obra
    );
    expect(dados.map((d) => d.valor).slice(0, 3)).toEqual([
      'Marés, volume 2',
      'Domínio público nos Estados Unidos',
      'Project Gutenberg',
    ]);
    expect(assuntoLegivel('Adultery -- Fiction')).toBe('Adultery, Fiction');
  });

  it('a extensão em páginas canônicas; no PDF, o tamanho do arquivo', () => {
    expect(extensaoDaObra(obra)).toBe('265 páginas, em português');
    expect(extensaoDaObra({ ...obra, idioma: null })).toBe('265 páginas');
    expect(extensaoDaObra({ ...obra, formato: 'pdf', totalCaracteres: null })).toBe('PDF, 410 KB');
  });
});

describe('Info · os textos acompanham a leitura', () => {
  it('o botão diz o que vai acontecer', () => {
    expect(botaoDeLer('quero_ler', 0, null)).toBe('Começar a ler');
    expect(botaoDeLer('lendo', 0.34, 106)).toBe('Continuar na página 106');
    expect(botaoDeLer('em_pausa', 0.34, 106)).toBe('Retomar na página 106');
    expect(botaoDeLer('lendo', 0.34, null)).toBe('Continuar a leitura');
    expect(botaoDeLer('concluido', 1, 265)).toBe('Abrir de novo');
  });

  it('a carta muda antes, durante e depois', () => {
    expect(textosDaCarta('quero_ler', 0).titulo).toBe('O que você espera dele?');
    expect(textosDaCarta('lendo', 0.1).titulo).toBe('Uma carta para o fim');
    expect(textosDaCarta('concluido', 1).titulo).toBe('A carta voltou');
  });

  it('puxar um fio nunca apaga o que já está escrito', () => {
    expect(puxarFio('', 'Parei de ler quando')).toBe('Parei de ler quando ');
    expect(puxarFio('Li na escola.\n', 'Parei de ler quando')).toBe(
      'Li na escola.\nParei de ler quando '
    );
  });

  it('a assinatura só diz a página quando ela é conhecida', () => {
    const em = new Date(2026, 11, 12).getTime();
    expect(assinaturaDaResenha(em, 106)).toBe('até a página 106 · 12 dez 2026');
    expect(assinaturaDaResenha(em, null)).toBe('12 dez 2026');
  });
});
