import { CARTELA_DE_TEMPERATURA, MARCAS_DE_BRILHO, TEMPERATURA_LUZ } from '@bookworm/core';
import { describe, expect, it } from 'vitest';
import {
  amostraDeBrilhoSobrePapel,
  amostraDeLuzSobrePapel,
  temasDeLeitura,
} from '../src/tema/leitura';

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

describe('Painel em fichário · a cartela de brilho', () => {
  it('a 100%, a amostra é o próprio papel claro', () => {
    expect(rgb(amostraDeBrilhoSobrePapel(1))).toEqual(rgb(temasDeLeitura.claro.fundo));
  });

  it('escurece como a camada sobre a página: cada canal na proporção do brilho', () => {
    const papel = rgb(temasDeLeitura.claro.fundo);
    expect(rgb(amostraDeBrilhoSobrePapel(0.5))).toEqual(papel.map((v) => Math.round(v * 0.5)));
  });

  it('cada amostra da cartela é mais escura que a seguinte', () => {
    const somas = MARCAS_DE_BRILHO.map((b) =>
      rgb(amostraDeBrilhoSobrePapel(b)).reduce((a, v) => a + v, 0)
    );
    for (let i = 1; i < somas.length; i++) expect(somas[i]).toBeGreaterThan(somas[i - 1] ?? 0);
  });
});
