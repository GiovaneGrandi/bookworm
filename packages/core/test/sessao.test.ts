import { describe, expect, it } from 'vitest';
import {
  AGUARDANDO,
  AJUSTES_DA_MESA_PADRAO,
  abrirNoLeitor,
  aoIniciarSessao,
  diaLocal,
  encerrar,
  fimDoDia,
  HUMORES,
  IDLE_TIMEOUT_MS,
  iniciar,
  interagir,
  irParaPrimeiroPlano,
  irParaSegundoPlano,
  normalizarAjustesDaMesa,
  normalizarHumor,
  paginasLidas,
  pedeComentario,
  SESSAO_MINIMA_MS,
  SESSAO_TIMEOUT_MS,
  tempoAtivoMs,
  tique,
  virarODia,
} from '../src';

const MIN = 60_000;
const base = { id: 's1', obraId: 'o1', parede: 1_000_000, mono: 0, dia: '2026-12-13' };
const ativa = () => iniciar(AGUARDANDO, base);
/** Lê até `ms`, com um toque por minuto: leitura de verdade, sem idle. */
const lendo = (ms: number) => {
  let s = ativa();
  for (let t = MIN; t <= ms; t += MIN) s = interagir(s, t);
  return interagir(s, ms);
};

describe('sessão — início (RN-03.5, RN-03.5d)', () => {
  it('nasce aguardando: abrir o livro não é sessão', () => {
    expect(AGUARDANDO.fase).toBe('aguardando');
  });

  it('iniciar leva a ativa, com o relógio partindo do toque', () => {
    expect(ativa().fase).toBe('ativa');
    expect(tempoAtivoMs(ativa(), 0)).toBe(0);
    expect(tempoAtivoMs(lendo(5 * MIN), 5 * MIN)).toBe(5 * MIN);
  });

  it('iniciar com uma sessão já em curso não a reinicia', () => {
    const s = interagir(ativa(), 2 * MIN);
    expect(iniciar(s, { ...base, id: 's2', mono: 3 * MIN })).toBe(s);
  });
});

describe('sessão — tempo ativo (RN-03.9, RN-03.10, RN-03.11)', () => {
  it('sem interação por mais de 90 s, o intervalo inteiro desde a última interação sai', () => {
    let s = interagir(ativa(), 1 * MIN);
    s = tique(s, 1 * MIN + IDLE_TIMEOUT_MS + 1);
    expect(s.fase).toBe('pausada');
    expect(tempoAtivoMs(s, 20 * MIN)).toBe(1 * MIN);
  });

  it('interagir depois do idle retoma e volta a contar dali', () => {
    let s = tique(ativa(), IDLE_TIMEOUT_MS + 1);
    s = interagir(s, 10 * MIN);
    expect(s.fase).toBe('ativa');
    expect(tempoAtivoMs(s, 11 * MIN)).toBe(1 * MIN);
  });

  it('segundo plano pausa na hora, sem esperar o idle', () => {
    let s = interagir(ativa(), 30_000);
    s = irParaSegundoPlano(s, { mono: 60_000, parede: base.parede + 60_000 });
    expect(s.fase).toBe('pausada');
    expect(tempoAtivoMs(s, 10 * MIN)).toBe(60_000);
  });

  it('segundo plano depois de um idle não conta o idle', () => {
    let s = interagir(ativa(), 10_000);
    s = irParaSegundoPlano(s, { mono: 10 * MIN, parede: base.parede + 10 * MIN });
    expect(tempoAtivoMs(s, 10 * MIN)).toBe(10_000);
  });

  it('voltar em menos de 30 min retoma a mesma sessão (RN-TEL.5)', () => {
    let s = irParaSegundoPlano(ativa(), { mono: MIN, parede: base.parede + MIN });
    const r = irParaPrimeiroPlano(s, { mono: 5 * MIN, parede: base.parede + 5 * MIN });
    expect(r.encerrada).toBeNull();
    s = r.estado;
    expect(s.fase).toBe('ativa');
    expect(s.fase === 'ativa' && s.id).toBe('s1');
    expect(tempoAtivoMs(s, 6 * MIN)).toBe(2 * MIN);
  });

  it('voltar depois de 30 min encerra por tempo e devolve o livro a aguardando', () => {
    const s = irParaSegundoPlano(ativa(), { mono: MIN, parede: base.parede + MIN });
    const r = irParaPrimeiroPlano(s, {
      mono: MIN + SESSAO_TIMEOUT_MS + 1,
      parede: base.parede + MIN + SESSAO_TIMEOUT_MS + 1,
    });
    expect(r.estado).toBe(AGUARDANDO);
    expect(r.encerrada?.motivo).toBe('timeout');
    expect(r.encerrada?.tempoAtivoMs).toBe(MIN);
  });
});

describe('sessão — fim (RN-03.6, RN-03.5b, RN-03.7)', () => {
  it('encerrar devolve aguardando e o registro da sessão', () => {
    const r = encerrar(lendo(14 * MIN), {
      motivo: 'encerrar',
      mono: 14 * MIN,
      parede: base.parede + 14 * MIN,
    });
    expect(r.estado).toBe(AGUARDANDO);
    expect(r.encerrada).toEqual({
      id: 's1',
      obraId: 'o1',
      dia: '2026-12-13',
      iniciadaEm: base.parede,
      encerradaEm: base.parede + 14 * MIN,
      tempoAtivoMs: 14 * MIN,
      curta: false,
      motivo: 'encerrar',
    });
  });

  it('por ora não há piso (Q-03.8): uma sessão de segundos já conta, não é curta', () => {
    expect(SESSAO_MINIMA_MS).toBe(0);
    const r = encerrar(ativa(), { motivo: 'saida', mono: 5_000, parede: 0 });
    expect(r.encerrada?.curta).toBe(false);
  });

  it('encerrar sem sessão não produz registro', () => {
    expect(encerrar(AGUARDANDO, { motivo: 'saida', mono: 0, parede: 0 }).encerrada).toBeNull();
  });
});

describe('sessão — o dia e as páginas (RN-03.6, RN-03.2)', () => {
  it('o dia é o do fuso do aparelho, com zero à esquerda', () => {
    expect(diaLocal(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(diaLocal(new Date(2026, 11, 13, 0, 1))).toBe('2026-12-13');
  });

  it('o fim do dia é o último milissegundo dele, no fuso do aparelho', () => {
    expect(fimDoDia('2026-12-13')).toBe(new Date(2026, 11, 13, 23, 59, 59, 999).getTime());
    expect(diaLocal(new Date(fimDoDia('2026-12-31') + 1))).toBe('2027-01-01');
  });

  it('as páginas lidas vão da página de abertura à de fechamento, nunca negativas', () => {
    expect(paginasLidas(201, 205)).toBe(4);
    expect(paginasLidas(205, 201)).toBe(0);
    expect(paginasLidas(null, 205)).toBeNull();
    expect(paginasLidas(201, null)).toBeNull();
  });
});

describe('sessão — virada do dia (RN-03.6)', () => {
  /** A meia-noite cai 10 min depois do início; o relógio do app só a vê 15 s depois. */
  const fimDoDia = base.parede + 10 * MIN;
  const depois = { mono: 10 * MIN + 15_000, parede: fimDoDia + 15_000 };

  it('fecha a sessão no fim do dia, não no tique que a percebeu', () => {
    const r = virarODia(lendo(10 * MIN), depois, { fimDoDia, primeiroPlano: true });
    expect(r.estado).toBe(AGUARDANDO);
    expect(r.encerrada?.motivo).toBe('virada');
    expect(r.encerrada?.encerradaEm).toBe(fimDoDia);
    expect(r.encerrada?.tempoAtivoMs).toBe(10 * MIN);
  });

  it('lendo e com o app à vista, emenda uma sessão nova', () => {
    expect(virarODia(lendo(10 * MIN), depois, { fimDoDia, primeiroPlano: true }).reabrir).toBe(
      true
    );
  });

  it('em segundo plano não abre sessão que ela não pediu', () => {
    const s = irParaSegundoPlano(lendo(5 * MIN), { mono: 5 * MIN, parede: base.parede + 5 * MIN });
    const r = virarODia(s, depois, { fimDoDia, primeiroPlano: false });
    expect(r.encerrada?.motivo).toBe('virada');
    expect(r.reabrir).toBe(false);
  });

  it('parada (idle) também só fecha, sem emendar', () => {
    const s = tique(interagir(ativa(), MIN), MIN + IDLE_TIMEOUT_MS + 1);
    expect(s.fase).toBe('pausada');
    expect(virarODia(s, depois, { fimDoDia, primeiroPlano: true }).reabrir).toBe(false);
    const semTique = interagir(ativa(), MIN); // ativa, mas calada há mais de 90 s
    expect(virarODia(semTique, depois, { fimDoDia, primeiroPlano: true }).reabrir).toBe(false);
  });

  it('sem sessão em curso, nada acontece', () => {
    const r = virarODia(AGUARDANDO, depois, { fimDoDia, primeiroPlano: true });
    expect(r.encerrada).toBeNull();
    expect(r.reabrir).toBe(false);
  });
});

describe('comentário ao fim (RN-03.33)', () => {
  const fim = (motivo: 'saida' | 'encerrar' | 'timeout' | 'troca' | 'virada', ms = 5 * MIN) =>
    encerrar(lendo(ms), { motivo, mono: ms, parede: 0 }).encerrada;

  it('pede ao sair ou encerrar, com a chave ligada', () => {
    expect(pedeComentario(fim('saida'), AJUSTES_DA_MESA_PADRAO)).toBe(true);
    expect(pedeComentario(fim('encerrar'), AJUSTES_DA_MESA_PADRAO)).toBe(true);
  });

  it('não pede por timeout, troca de obra ou virada do dia', () => {
    for (const m of ['timeout', 'troca', 'virada'] as const) {
      expect(pedeComentario(fim(m), AJUSTES_DA_MESA_PADRAO)).toBe(false);
    }
  });

  it('não pede depois de sessão curta nem com a chave desligada (RN-03.33a, RN-03.33b)', () => {
    const curta = fim('saida');
    expect(curta && pedeComentario({ ...curta, curta: true }, AJUSTES_DA_MESA_PADRAO)).toBe(false);
    expect(pedeComentario(fim('saida', 5_000), AJUSTES_DA_MESA_PADRAO)).toBe(true);
    expect(
      pedeComentario(fim('saida'), { ...AJUSTES_DA_MESA_PADRAO, pedirComentario: false })
    ).toBe(false);
  });

  it('as cinco palavras de humor, e só elas', () => {
    expect(HUMORES).toEqual(['absorto', 'tranquilo', 'disperso', 'cansado', 'emocionado']);
    expect(normalizarHumor('disperso')).toBe('disperso');
    expect(normalizarHumor('feliz')).toBeNull();
    expect(normalizarHumor(null)).toBeNull();
  });
});

describe('ajustes da mesa', () => {
  it('vêm com início manual e comentário ligados', () => {
    expect(AJUSTES_DA_MESA_PADRAO).toEqual({ inicioManual: true, pedirComentario: true });
  });

  it('valor inválido vira o padrão, campo a campo', () => {
    expect(normalizarAjustesDaMesa(null)).toEqual(AJUSTES_DA_MESA_PADRAO);
    expect(normalizarAjustesDaMesa({ inicioManual: false, pedirComentario: 'sim' })).toEqual({
      inicioManual: false,
      pedirComentario: true,
    });
  });
});

describe('a obra e a sessão (RN-02.6)', () => {
  const obra = { id: 'o1', estado: 'quero_ler' as const, abertoEm: null, importadoEm: 1 };

  it('abrir um livro que não está em leitura não o põe em "lendo"', () => {
    expect(abrirNoLeitor(obra, 50)).toEqual(obra);
  });

  it('abrir um livro em leitura só o traz para o alto da mesa', () => {
    const lendo = { ...obra, estado: 'lendo' as const, abertoEm: 10 };
    expect(abrirNoLeitor(lendo, 50)).toEqual({ ...lendo, abertoEm: 50 });
  });

  it('a primeira sessão põe em "lendo" e pousa na mesa', () => {
    expect(aoIniciarSessao(obra, 50)).toEqual({ ...obra, estado: 'lendo', abertoEm: 50 });
    const pausado = { ...obra, estado: 'em_pausa' as const };
    expect(aoIniciarSessao(pausado, 50).estado).toBe('lendo');
  });

  it('ler de novo um livro concluído ou abandonado não muda o estado dele', () => {
    for (const estado of ['concluido', 'abandonado'] as const) {
      const fechado = { ...obra, estado, abertoEm: 10 };
      expect(aoIniciarSessao(fechado, 50)).toEqual(fechado);
    }
  });
});
