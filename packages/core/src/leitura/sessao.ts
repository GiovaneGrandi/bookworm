// A sessão de leitura como máquina de estados (RN-TEL.1, RN-TEL.62): aguardando → ativa ⇄
// pausada → encerrada → aguardando. Funções puras: quem chama passa os dois relógios, o
// monotônico (`mono`, para duração: RN-TEL.7) e o de parede (`parede`, para datas: RN-TEL.8).

import type { ObraNaBiblioteca } from '../biblioteca/estados';

/** RN-03.10 — sem interação por mais que isto, o intervalo desde a última interação sai. */
export const IDLE_TIMEOUT_MS = 90_000;
/** RN-03.6 — fora do app por mais que isto, a sessão se encerra. */
export const SESSAO_TIMEOUT_MS = 30 * 60_000;
/**
 * RN-03.7 — abaixo disto, a sessão é curta. Zerado por ora (13/12/2026, Q-03.8): nos testes
 * toda sessão conta e abre o cartão; o piso será calibrado depois. O mecanismo fica.
 */
export const SESSAO_MINIMA_MS = 0;

export type MotivoDoFim = 'saida' | 'encerrar' | 'timeout' | 'troca' | 'virada' | 'orfa';

type EmCurso = {
  id: string;
  obraId: string;
  /** O dia, no fuso da leitora, a que a sessão pertence (RN-03.6). */
  dia: string;
  iniciadaEm: number;
  /** Tempo ativo já fechado, antes do trecho corrente. */
  acumuladoMs: number;
  /** Relógio monotônico do começo do trecho corrente (só vale na ativa). */
  desde: number;
  ultimaInteracao: number;
};

export type EstadoSessao =
  | { fase: 'aguardando' }
  | (EmCurso & { fase: 'ativa' })
  | (EmCurso & { fase: 'pausada'; motivo: 'idle' | 'sistema'; pausadaEm: number });

export type SessaoEncerrada = {
  id: string;
  obraId: string;
  dia: string;
  iniciadaEm: number;
  encerradaEm: number;
  tempoAtivoMs: number;
  curta: boolean;
  motivo: MotivoDoFim;
};

export type Relogios = { mono: number; parede: number };
export type Transicao = { estado: EstadoSessao; encerrada: SessaoEncerrada | null };

export const AGUARDANDO: EstadoSessao = { fase: 'aguardando' };

/** O toque em Iniciar sessão, ou a primeira evidência de leitura no início automático. */
export function iniciar(
  s: EstadoSessao,
  n: { id: string; obraId: string; dia: string } & Relogios
): EstadoSessao {
  if (s.fase !== 'aguardando') return s;
  return {
    fase: 'ativa',
    id: n.id,
    obraId: n.obraId,
    dia: n.dia,
    iniciadaEm: n.parede,
    acumuladoMs: 0,
    desde: n.mono,
    ultimaInteracao: n.mono,
  };
}

/** Até onde o trecho ativo corrente conta: a última interação, se o idle já passou. */
function fimDoTrecho(s: EmCurso, mono: number): number {
  return mono - s.ultimaInteracao > IDLE_TIMEOUT_MS ? s.ultimaInteracao : mono;
}

export function tempoAtivoMs(s: EstadoSessao, mono: number): number {
  if (s.fase === 'aguardando') return 0;
  if (s.fase === 'pausada') return s.acumuladoMs;
  return s.acumuladoMs + Math.max(0, fimDoTrecho(s, mono) - s.desde);
}

function pausar(
  s: EmCurso & { fase: 'ativa' },
  mono: number,
  motivo: 'idle' | 'sistema'
): EstadoSessao {
  return { ...s, fase: 'pausada', motivo, pausadaEm: mono, acumuladoMs: tempoAtivoMs(s, mono) };
}

/** Toque, virada, grifo: qualquer sinal de que ela está ali (RN-03.10). */
export function interagir(s: EstadoSessao, mono: number): EstadoSessao {
  if (s.fase === 'aguardando') return s;
  if (s.fase === 'ativa') {
    if (mono - s.ultimaInteracao > IDLE_TIMEOUT_MS) {
      return { ...s, acumuladoMs: tempoAtivoMs(s, mono), ...retomada(mono) };
    }
    return { ...s, ultimaInteracao: mono };
  }
  if (s.motivo === 'idle') return { ...semPausa(s), ...retomada(mono) };
  return s; // pausada pelo sistema: só a volta ao primeiro plano retoma
}

function retomada(mono: number) {
  return { fase: 'ativa' as const, desde: mono, ultimaInteracao: mono };
}

function semPausa(s: Extract<EstadoSessao, { fase: 'pausada' }>): EmCurso {
  const { fase: _f, motivo: _m, pausadaEm: _p, ...resto } = s;
  return resto;
}

/** O relógio do app passando: vira pausa por idle quando ela some sem sair. */
export function tique(s: EstadoSessao, mono: number): EstadoSessao {
  if (s.fase !== 'ativa' || mono - s.ultimaInteracao <= IDLE_TIMEOUT_MS) return s;
  return pausar(s, mono, 'idle');
}

/** RN-03.11 — saiu do app: pausa na hora. Guarda a parede para medir a ausência. */
export function irParaSegundoPlano(s: EstadoSessao, r: Relogios): EstadoSessao {
  if (s.fase === 'aguardando') return s;
  const base = s.fase === 'ativa' ? pausar(s, r.mono, 'sistema') : s;
  if (base.fase !== 'pausada') return base;
  return { ...base, motivo: 'sistema', pausadaEm: r.parede };
}

/** RN-TEL.5 — voltou: dentro de 30 min retoma; depois, encerra por tempo. */
export function irParaPrimeiroPlano(s: EstadoSessao, r: Relogios): Transicao {
  if (s.fase !== 'pausada' || s.motivo !== 'sistema') return { estado: s, encerrada: null };
  if (r.parede - s.pausadaEm > SESSAO_TIMEOUT_MS) {
    return encerrar(s, { motivo: 'timeout', mono: r.mono, parede: s.pausadaEm });
  }
  return { estado: { ...semPausa(s), ...retomada(r.mono) }, encerrada: null };
}

export function encerrar(s: EstadoSessao, f: { motivo: MotivoDoFim } & Relogios): Transicao {
  if (s.fase === 'aguardando') return { estado: s, encerrada: null };
  const tempo = tempoAtivoMs(s, f.mono);
  return {
    estado: AGUARDANDO,
    encerrada: {
      id: s.id,
      obraId: s.obraId,
      dia: s.dia,
      iniciadaEm: s.iniciadaEm,
      encerradaEm: f.parede,
      tempoAtivoMs: tempo,
      curta: tempo < SESSAO_MINIMA_MS,
      motivo: f.motivo,
    },
  };
}

const dois = (n: number) => String(n).padStart(2, '0');

/** O dia, no fuso do aparelho, a que a sessão pertence (RN-03.6). */
export function diaLocal(d: Date): string {
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

/** O último instante do dia `aaaa-mm-dd`, no fuso do aparelho: onde a virada fecha a sessão. */
export function fimDoDia(dia: string): number {
  const [a = 0, m = 1, d = 1] = dia.split('-').map(Number);
  return new Date(a, m - 1, d, 23, 59, 59, 999).getTime();
}

/** As páginas que a sessão andou, da página em que abriu à em que fechou; null sem as duas. */
export function paginasLidas(inicio: number | null, fim: number | null): number | null {
  return inicio !== null && fim !== null ? Math.max(0, fim - inicio) : null;
}

/**
 * RN-03.6 — o dia virou com a sessão em curso. Ela fecha no fim do dia (não no tique que o
 * percebeu) e só emenda uma nova se a leitora estava lendo de fato, com o app à vista: sessão
 * pausada, em segundo plano ou calada há mais que o idle apenas fecha.
 */
export function virarODia(
  s: EstadoSessao,
  r: Relogios,
  o: { fimDoDia: number; primeiroPlano: boolean }
): Transicao & { reabrir: boolean } {
  if (s.fase === 'aguardando') return { estado: s, encerrada: null, reabrir: false };
  const atraso = Math.max(0, r.parede - o.fimDoDia);
  const mono = r.mono - atraso;
  const lendo = s.fase === 'ativa' && mono - s.ultimaInteracao <= IDLE_TIMEOUT_MS;
  const t = encerrar(s, { motivo: 'virada', mono, parede: Math.min(r.parede, o.fimDoDia) });
  return { ...t, reabrir: lendo && o.primeiroPlano };
}

// --- Comentário ao fim (RN-03.33) e os ajustes da mesa (RN-03.5d, RN-03.33a) ---

export const HUMORES = ['absorto', 'tranquilo', 'disperso', 'cansado', 'emocionado'] as const;
export type Humor = (typeof HUMORES)[number];

export function normalizarHumor(valor: unknown): Humor | null {
  return HUMORES.includes(valor as Humor) ? (valor as Humor) : null;
}

export type AjustesDaMesa = {
  /** RN-03.5d — o livro abre travado e a sessão espera o toque em Iniciar sessão. */
  inicioManual: boolean;
  /** RN-03.33a — o cartão de comentário ao encerrar. */
  pedirComentario: boolean;
};

export const AJUSTES_DA_MESA_PADRAO: AjustesDaMesa = { inicioManual: true, pedirComentario: true };

export function normalizarAjustesDaMesa(valor: unknown): AjustesDaMesa {
  const v = (valor && typeof valor === 'object' ? valor : {}) as Record<string, unknown>;
  const bool = (k: keyof AjustesDaMesa) =>
    typeof v[k] === 'boolean' ? (v[k] as boolean) : AJUSTES_DA_MESA_PADRAO[k];
  return { inicioManual: bool('inicioManual'), pedirComentario: bool('pedirComentario') };
}

/** O cartão só abre quando ela está ali para respondê-lo, e a leitura valeu um comentário. */
export function pedeComentario(
  s: SessaoEncerrada | null,
  ajustes: Pick<AjustesDaMesa, 'pedirComentario'>
): boolean {
  if (!s || !ajustes.pedirComentario || s.curta) return false;
  return s.motivo === 'saida' || s.motivo === 'encerrar';
}

// --- A obra e a sessão (RN-02.6) ---

/** Abrir no leitor não é ler: só o livro já em leitura sobe para o alto da mesa. */
export function abrirNoLeitor<T extends ObraNaBiblioteca>(obra: T, agora: number): T {
  return obra.estado === 'lendo' ? { ...obra, abertoEm: agora } : obra;
}

/**
 * A sessão começou: a obra vai a "lendo" e pousa na mesa (RN-02.6, RN-DV.4). Isso vale para o
 * livro que ela quer ler ou tinha pausado; reler um concluído ou abandonado não muda o estado.
 */
export function aoIniciarSessao<T extends ObraNaBiblioteca>(obra: T, agora: number): T {
  if (obra.estado === 'concluido' || obra.estado === 'abandonado') return obra;
  return { ...obra, estado: 'lendo', abertoEm: agora };
}
