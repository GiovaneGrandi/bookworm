import { describe, expect, it } from 'vitest';
import {
  diaLocal,
  fimDoDia,
  minutosLidos,
  quandoNaFicha,
  rotuloDosAjustes,
  trechoLido,
} from '../src/sessao';

describe('Sessão · o dia e a hora na ficha de início', () => {
  it('o dia é o do fuso do aparelho, com zero à esquerda', () => {
    expect(diaLocal(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(diaLocal(new Date(2026, 11, 13, 0, 1))).toBe('2026-12-13');
  });

  it('o fim do dia é o último milissegundo dele, no fuso do aparelho (RN-03.6)', () => {
    expect(fimDoDia('2026-12-13')).toBe(new Date(2026, 11, 13, 23, 59, 59, 999).getTime());
    expect(diaLocal(new Date(fimDoDia('2026-12-31') + 1))).toBe('2027-01-01');
  });

  it('a ficha diz o dia da semana, a data curta e a hora', () => {
    expect(quandoNaFicha(new Date(2026, 11, 13, 18, 42))).toBe('Domingo, 13 dez · 18:42');
    expect(quandoNaFicha(new Date(2026, 2, 2, 7, 5))).toBe('Segunda, 2 mar · 07:05');
  });
});

describe('Sessão · o tempo no cartão', () => {
  it('menos de um minuto aparece em segundos, nunca como zero', () => {
    expect(minutosLidos(40_000)).toBe('40 s');
    expect(minutosLidos(300)).toBe('1 s');
    expect(minutosLidos(59_600)).toBe('1 min');
    expect(minutosLidos(14 * 60_000 + 20_000)).toBe('14 min');
  });

  it('de uma hora em diante, horas e minutos', () => {
    expect(minutosLidos(75 * 60_000)).toBe('1 h 15');
    expect(minutosLidos(120 * 60_000)).toBe('2 h');
  });
});

describe('Sessão · o trecho lido, na aba Leituras', () => {
  it('de onde a onde, ou só a página quando não saiu dela', () => {
    expect(trechoLido(201, 205)).toBe('p. 201 → 205');
    expect(trechoLido(208, 208)).toBe('p. 208');
  });

  it('voltando atrás, mostra o caminho como foi; sem página conhecida, nada', () => {
    expect(trechoLido(205, 201)).toBe('p. 205 → 201');
    expect(trechoLido(null, 12)).toBeNull();
    expect(trechoLido(3, null)).toBe('p. 3');
  });
});

describe('Sessão · o que a placa dos Ajustes anuncia na mesa', () => {
  it('diz o estado das duas chaves', () => {
    expect(rotuloDosAjustes({ inicioManual: true, pedirComentario: true })).toBe(
      'Ajustes. Início da sessão à mão; comentário ao encerrar ligado.'
    );
    expect(rotuloDosAjustes({ inicioManual: false, pedirComentario: false })).toBe(
      'Ajustes. Início da sessão automático; comentário ao encerrar desligado.'
    );
  });
});
