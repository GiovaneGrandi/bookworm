import { describe, expect, it } from 'vitest';
import { aoSelecionar, emLista, juntarNota, lugarDoBalao, verbeteComoNota } from '../src/estojo';

const locator = { href: 'a.xhtml', type: 'application/xhtml+xml' };
const selecao = { trecho: 'casmurro', locator };

describe('o estojo segue a seleção da página', () => {
  it('sobe com a seleção e some quando ela se desfaz', () => {
    const aberto = aoSelecionar(null, selecao, true);
    expect(aberto).toEqual({ folha: 'menu', ...selecao, viva: true });
    expect(aoSelecionar(aberto, null, true)).toBeNull();
  });
  it('na primeira vez abre o guia', () => {
    expect(aoSelecionar(null, selecao, false)?.folha).toBe('guia');
  });
  it('esticar o trecho atualiza o que está no estojo', () => {
    const maior = { trecho: 'Dom casmurro', locator };
    const antes = { folha: 'menu' as const, ...selecao, viva: true, fundo: 500 };
    expect(aoSelecionar(antes, maior, true)).toMatchObject({ ...maior, fundo: 500 });
  });
  it('com uma folha aberta, perder a seleção não fecha nada', () => {
    const nota = { folha: 'nota' as const, ...selecao, viva: true };
    expect(aoSelecionar(nota, null, true)).toBe(nota);
  });
  it('um grifo tocado não depende da seleção', () => {
    const grifo = { folha: 'menu' as const, ...selecao, grifoId: '1' };
    expect(aoSelecionar(grifo, null, true)).toBe(grifo);
    expect(aoSelecionar(grifo, selecao, true)?.grifoId).toBeUndefined();
  });
  it('no toque duplo, a posição da palavra chega depois e o dicionário continua aberto', () => {
    expect(aoSelecionar({ folha: 'dicionario', trecho: 'casmurro' }, selecao, true)).toEqual({
      folha: 'dicionario',
      ...selecao,
    });
  });
});

describe('o que vai para a nota', () => {
  it('o verbete vira texto corrido', () => {
    expect(
      verbeteComoNota([
        { palavra: 'casmurro', idioma: 'pt', classe: 'adjetivo', sentidos: ['calado', 'teimoso'] },
        { palavra: 'casmurro', idioma: 'pt', classe: 'substantivo', sentidos: ['tojo'] },
      ])
    ).toBe('casmurro (adjetivo): 1. calado; 2. teimoso\ncasmurro (substantivo): tojo');
  });
  it('soma à nota que já existe', () => {
    expect(juntarNota('oi', 'x')).toBe('oi\nx');
    expect(juntarNota(null, 'x')).toBe('x');
  });
  it('lista os idiomas que faltam', () => {
    expect(emLista(['português', 'italiano'])).toBe('português e italiano');
    expect(emLista(['italiano'])).toBe('italiano');
  });
});

describe('as folhas do estojo soltam o teclado', () => {
  it('folha com campo que abre o teclado sozinho o fecha ao sair', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const pasta = new URL('../src/componentes/estojo/', import.meta.url);
    const comTeclado = readdirSync(pasta)
      .map((nome) => [nome, readFileSync(new URL(nome, pasta), 'utf8')] as const)
      .filter(([, fonte]) => /autoFocus/.test(fonte));
    expect(comTeclado.length).toBeGreaterThan(0);
    for (const [nome, fonte] of comTeclado) {
      expect(fonte, nome).toMatch(/Keyboard\.dismiss\(\)/);
    }
  });
});

describe('o balão da nota, ao tocar num grifo anotado', () => {
  const tela = { topo: 40, base: 760 };

  it('fica acima do grifo quando cabe, com a ponta apontando para baixo', () => {
    expect(lugarDoBalao({ toque: 500, altura: 120, ...tela })).toEqual({
      top: 500 - 18 - 120,
      acima: true,
    });
  });

  it('perto do alto da tela, desce para baixo do grifo', () => {
    expect(lugarDoBalao({ toque: 100, altura: 120, ...tela })).toEqual({
      top: 100 + 18,
      acima: false,
    });
  });

  it('nota longa que não cabe em lugar nenhum fica dentro da tela', () => {
    const lugar = lugarDoBalao({ toque: 120, altura: 700, ...tela });
    expect(lugar.top).toBeGreaterThanOrEqual(tela.topo);
    expect(lugar.top + 700).toBeLessThanOrEqual(tela.base);
  });
});
