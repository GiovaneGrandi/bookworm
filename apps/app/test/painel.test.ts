import { CARTELA_DE_TEMPERATURA, TEMPERATURA_LUZ } from '@bookworm/core';
import { describe, expect, it } from 'vitest';
import { amostraDeLuzSobrePapel, temasDeLeitura } from '../src/tema/leitura';

function rgb(cor: string): number[] {
  if (cor.startsWith('#')) {
    const n = Number.parseInt(cor.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  return (cor.match(/[0-9]+/g) ?? []).map(Number);
}

describe('Painel em fichário · a cartela de luz', () => {
  it('no neutro, a amostra é o próprio papel claro, sem tingir', () => {
    expect(rgb(amostraDeLuzSobrePapel(TEMPERATURA_LUZ.padrao))).toEqual(
      rgb(temasDeLeitura.claro.fundo)
    );
  });

  it('a vela tinge de âmbar e o céu de azul: o quente perde azul, o frio perde vermelho', () => {
    const [rq = 0, , bq = 0] = rgb(amostraDeLuzSobrePapel(TEMPERATURA_LUZ.min));
    const [rf = 0, , bf = 0] = rgb(amostraDeLuzSobrePapel(TEMPERATURA_LUZ.max));
    expect(rq).toBeGreaterThan(bq);
    expect(bf).toBeGreaterThan(rf);
  });

  it('cada amostra da cartela tem uma cor diferente', () => {
    const cores = CARTELA_DE_TEMPERATURA.map(amostraDeLuzSobrePapel);
    expect(new Set(cores).size).toBe(CARTELA_DE_TEMPERATURA.length);
  });
});
