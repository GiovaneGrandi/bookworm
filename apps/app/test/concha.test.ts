import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { respiroDaDobra } from '../src/estante';
import {
  arranjoDoLeitor,
  composicaoDaJanela,
  duasMetades,
  ehConcha,
  FAIXA_DA_DOBRA,
  leitorDividido,
} from '../src/janela';
import { COMPOSICOES, composicaoDaConcha, encaixarNaDobra } from '../src/mesa';

const FLIP = { largura: 360, altura: 840, dobraHorizontal: true };
const EMULADOR = { largura: 360, altura: 878.67, dobraHorizontal: true };
const RAZR = { largura: 408, altura: 997, dobraHorizontal: true };
const p = { paginasAbertas: 'duas', rolagem: false } as const;

describe('RN-DV.15 · a dobra horizontal no meio de uma janela em pé e estreita', () => {
  it('vale a mesa do Flip; sem a dobra, a do celular', () => {
    for (const j of [FLIP, EMULADOR, RAZR]) {
      expect(ehConcha(j)).toBe(true);
      expect(composicaoDaJanela(j)).toBe('concha');
      expect(duasMetades(j)).toBe(false);
      expect(composicaoDaJanela({ ...j, dobraHorizontal: false })).toBe('prancha');
    }
  });

  it('o dobrável grande girado, com a dobra deitada, não vira Flip', () => {
    expect(ehConcha({ largura: 960, altura: 864, dobraHorizontal: true })).toBe(false);
    expect(ehConcha({ largura: 768, altura: 1024, dobraHorizontal: true })).toBe(false);
    expect(ehConcha({ largura: 840, altura: 360, dobraHorizontal: true })).toBe(false);
  });
});

describe('RN-DV.19 · o livro embaixo, os objetos em cima', () => {
  const objetos = ['ajustes', 'jardim', 'desempenho', 'biblioteca', 'bandeja'] as const;

  it.each([FLIP, EMULADOR, RAZR])('nada cruza a dobra em $largura × $altura', (janela) => {
    const c = composicaoDaConcha(janela, 24);
    const { escala, y } = encaixarNaDobra(janela, c);
    const naTela = (v: number) => y + v * escala;
    const meio = janela.altura / 2;
    for (const nome of objetos) {
      const o = c[nome];
      const etiqueta = o.etiquetaEm.top ?? 0;
      expect(naTela(o.top + o.altura)).toBeLessThanOrEqual(meio - FAIXA_DA_DOBRA / 2);
      expect(naTela(o.top + etiqueta)).toBeLessThan(meio - FAIXA_DA_DOBRA);
    }
    expect(naTela(c.fitas)).toBeGreaterThanOrEqual(meio + FAIXA_DA_DOBRA / 2);
    expect(naTela(c.livro.top)).toBeGreaterThan(naTela(c.fitas));
    expect(naTela(c.bandejaVazia.top)).toBeGreaterThan(meio + FAIXA_DA_DOBRA / 2);
  });

  it('o livro usa quase toda a largura, e as vizinhas são cortadas na borda de baixo', () => {
    for (const janela of [FLIP, EMULADOR, RAZR]) {
      const c = composicaoDaConcha(janela, 24);
      expect(c.livro.largura / c.largura).toBeGreaterThan(0.85);
      for (const v of [c.anterior, c.proximo]) {
        expect(v.top).toBeGreaterThan(c.livro.top + c.livro.altura);
        expect(v.top + v.altura).toBeGreaterThan(c.altura);
        expect(c.altura - v.top).toBeGreaterThan(48);
      }
      expect(c.anterior.left).toBeLessThan(c.proximo.left);
    }
  });

  it('a altura que sobra vira espaço, nunca objeto esticado (RN-DV.24)', () => {
    const c = composicaoDaConcha(EMULADOR, 24);
    expect(c.livro.altura).toBe(COMPOSICOES.concha.livro.altura);
    expect(c.altura).toBeCloseTo(EMULADOR.altura, 1);
    expect(c.jardim.top).toBeGreaterThan(COMPOSICOES.concha.jardim.top);
  });

  it('numa janela mais larga, tudo cresce na mesma proporção (RN-DV.27)', () => {
    const { escala, x } = encaixarNaDobra(RAZR, composicaoDaConcha(RAZR, 24));
    expect(escala).toBeCloseTo(408 / 360, 2);
    expect(x).toBeCloseTo(0, 1);
  });

  it('a data desce quando a barra de status é alta', () => {
    expect(composicaoDaConcha(FLIP, 24).cabeca.top).toBe(COMPOSICOES.concha.cabeca.top);
    expect(composicaoDaConcha(FLIP, 40).cabeca.top).toBeGreaterThan(40);
  });
});

describe('RN-DV.21 · o leitor', () => {
  it('aberto, uma página só; meio dobrado, dividido', () => {
    expect(arranjoDoLeitor(FLIP, p, true)).toBe('folha');
    expect(leitorDividido(FLIP)).toBe(false);
    expect(leitorDividido({ ...FLIP, meioDobrada: true })).toBe(true);
  });

  it('meio dobrado sem ser Flip (o Fold em pé como livro) não divide', () => {
    expect(
      leitorDividido({ largura: 864, altura: 960, dobraVertical: true, meioDobrada: true })
    ).toBe(false);
  });

  it('dobrar entra na paginação, para o ponto da leitura voltar', () => {
    const leitor = readFileSync(join(__dirname, '../app/leitor/[id].tsx'), 'utf8');
    expect(leitor).toMatch(/const paginacao = `[^`]*\$\{dividido/);
  });
});

describe('RN-DV.22 · nenhuma capa cruza a dobra na estante', () => {
  const base = { fileiras: 5, altura: 150, vao: 18 };
  const cruza = (dobra: number) => {
    const r = respiroDaDobra({ ...base, dobra });
    for (let i = 0; i < base.fileiras; i++) {
      const y = i * (base.altura + base.vao) + (r && i >= r.fileira ? r.respiro : 0);
      if (y < dobra + FAIXA_DA_DOBRA / 2 && y + base.altura > dobra - FAIXA_DA_DOBRA / 2)
        return true;
    }
    return false;
  };

  it('a fileira que cairia na dobra desce para baixo dela', () => {
    for (let dobra = 0; dobra < 800; dobra += 7) expect(cruza(dobra)).toBe(false);
  });

  it('sem fileira na dobra, nada muda', () => {
    expect(respiroDaDobra({ ...base, fileiras: 1, dobra: 300 })).toBeNull();
    expect(respiroDaDobra({ ...base, altura: 0, dobra: 300 })).toBeNull();
  });
});

describe('RN-DV.20 · Importar e Ajustes abrem na tela toda, como no celular', () => {
  const ler = (a: string) => readFileSync(join(__dirname, '..', a), 'utf-8');

  it('a folha e a bandeja só olham para as metades lado a lado, não para o Flip', () => {
    for (const a of ['src/componentes/BwFolha.tsx', 'app/bandeja.tsx']) {
      expect(ler(a)).toMatch(/\bmetades\b[^;]*\} = useMetades\(\)/);
      expect(ler(a)).not.toMatch(/\bconcha\b/);
    }
  });

  it('a mesa ergue a folha do objeto, sem ficar viva atrás dela', () => {
    expect(ler('src/componentes/mesa/BwMesa.tsx')).toMatch(
      /const meiaTela = aoLado !== undefined \|\| janela\.metades;/
    );
  });
});
