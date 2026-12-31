import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ABAS_DO_PAINEL } from '@bookworm/core';
import { describe, expect, it } from 'vitest';
import { AJUSTES_DO_LEITOR, abrirAjustes, ondeReabrir, ondeVoltar, restaurar } from '../src/leitor';

describe('Leitor · um só ícone de ajustes, em tela cheia', () => {
  it('as três fichas, na ordem: luz, letra, página, cobrindo todos os controles', () => {
    expect(AJUSTES_DO_LEITOR.fichas).toEqual(['luz', 'letra', 'pagina']);
    const cobertos = AJUSTES_DO_LEITOR.fichas.flatMap((a) => ABAS_DO_PAINEL[a]);
    expect(new Set(cobertos).size).toBe(Object.values(ABAS_DO_PAINEL).flat().length);
  });

  it('a letra fica só com fonte e tamanhos; a página, com a formatação', () => {
    expect(ABAS_DO_PAINEL.letra).toEqual(['face', 'ajusteCorpo', 'ajusteEntrelinha']);
    expect(ABAS_DO_PAINEL.pagina).toEqual(['margem', 'alinhamento', 'ancora', 'retornoSensorial']);
  });

  it('na primeira vez, os ajustes abrem na luz', () => {
    expect(abrirAjustes(null)).toBe('luz');
  });

  it('depois, abrem na última ficha que a leitora usou', () => {
    expect(abrirAjustes('pagina')).toBe('pagina');
  });

  it('o leitor de tela ouve o que o ícone guarda', () => {
    expect(AJUSTES_DO_LEITOR.rotulo.length).toBeGreaterThan(8);
  });
});

describe('Leitor · restaurar ao padrão, com confirmação', () => {
  it('o botão da ficha diz qual ficha ele restaura', () => {
    expect(restaurar('luz').botao).toBe('↺ Restaurar Luz');
    expect(restaurar('letra').botao).toBe('↺ Restaurar Letra');
    expect(restaurar('pagina').botao).toBe('↺ Restaurar Página');
    expect(restaurar('tudo').botao).toBe('↺ Restaurar tudo');
  });

  it('a confirmação pergunta pelo alvo e diz o que volta ao padrão', () => {
    const luz = restaurar('luz');
    expect(luz.pergunta).toBe('Restaurar a Luz?');
    expect(luz.explicacao).toMatch(/temperatura, brilho, tema/i);
    const tudo = restaurar('tudo');
    expect(tudo.pergunta).toBe('Restaurar tudo?');
    expect(tudo.explicacao).toMatch(/Luz, Letra e Página/);
  });

  it('restaurar nunca apaga as predefinições guardadas, e a confirmação diz isso', () => {
    for (const alvo of ['luz', 'letra', 'pagina', 'tudo'] as const) {
      expect(restaurar(alvo).explicacao).toMatch(/predefinições/i);
    }
  });
});

describe('Leitor · sem a barra "Aa · luz, letra e página"', () => {
  it('o leitor não monta mais a barra de texto', () => {
    const fonte = readFileSync(join(__dirname, '..', 'app/leitor/[id].tsx'), 'utf-8');
    expect(fonte).not.toMatch(/luz, letra e página/i);
  });
});

describe('Leitor · reabrir onde a leitora parou (RN-02.9)', () => {
  const guardada = {
    href: 'cap.xhtml',
    type: 'application/xhtml+xml',
    title: 'II',
    locations: { progression: 0.0333, position: 5, totalProgression: 0.0237 },
    // O começo do parágrafo em que a página começa, que pode estar na página anterior.
    text: { highlight: 'Vivo só, com um creado.', after: ' A casa em que moro' },
  };
  it('volta pela fração exata da página, sem procurar o começo do parágrafo', () => {
    const reabrir = ondeReabrir(guardada);
    expect(reabrir?.locations).toEqual(guardada.locations);
    expect(reabrir?.href).toBe('cap.xhtml');
    expect(reabrir).not.toHaveProperty('text');
  });
  it('sem posição guardada, abre do começo', () => {
    expect(ondeReabrir(undefined)).toBeUndefined();
  });
  it('dobrar e abrir: na mesma paginação, a página exata; noutra, o parágrafo', () => {
    const posicao = {
      href: 'cap.xhtml',
      type: 'application/xhtml+xml',
      locations: { progression: 0.4 },
      text: { highlight: 'Vivo só, com um creado.' },
    };
    expect(ondeVoltar(posicao, true)).toEqual(ondeReabrir(posicao));
    expect(ondeVoltar(posicao, false)).toBe(posicao);
    expect(ondeVoltar(undefined, true)).toBeUndefined();
  });
});
