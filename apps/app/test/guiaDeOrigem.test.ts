import { describe, expect, it } from 'vitest';
import { mostraOGuia, ORIGENS } from '../src/guiaDeOrigem';

describe('RN-02.1i · o guia de onde vem o livro', () => {
  const textoDe = (id: string) => {
    const o = ORIGENS.find((origem) => origem.id === id);
    return o ? [...o.passos, o.limite].join(' ') : '';
  };

  it('cobre Amazon, Google, compra direta e o arquivo .acsm', () => {
    expect(ORIGENS.map((o) => o.id)).toEqual(['amazon', 'google', 'direta', 'acsm']);
  });

  it('toda origem diz também o que não dá para trazer', () => {
    for (const o of ORIGENS) {
      expect(o.passos.length).toBeGreaterThan(0);
      expect(o.limite.length).toBeGreaterThan(0);
    }
  });

  it('usa os nomes que a leitora encontra nas lojas', () => {
    expect(textoDe('amazon')).toContain('Gerencie seu conteúdo e dispositivos');
    expect(textoDe('google')).toContain('Exportar');
  });

  it('nunca ensina a tirar a trava', () => {
    const tudo = ORIGENS.map((o) => textoDe(o.id)).join(' ');
    expect(tudo).not.toMatch(/calibre|dedrm|remov|quebrar|desbloque/i);
  });

  it('aparece no convite e na recusa, e sai quando o livro já entrou', () => {
    expect(mostraOGuia(null)).toBe(true);
    expect(mostraOGuia({ tipo: 'recusada' })).toBe(true);
    expect(mostraOGuia({ tipo: 'importada' })).toBe(false);
    expect(mostraOGuia({ tipo: 'ja_na_gaveta' })).toBe(false);
  });
});
