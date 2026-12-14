import type { AjustesDaMesa } from '@bookworm/core';

// O que a sessão de leitura mostra: o dia a que pertence, a hora na ficha de início e o tempo
// no cartão ao encerrar. Sem I/O: o leitor e os testes usam as mesmas funções.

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

const SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** "Domingo, 13 dez · 18:42": o carimbo datado da ficha de início. */
export function quandoNaFicha(d: Date): string {
  return `${SEMANA[d.getDay()]}, ${d.getDate()} ${MESES[d.getMonth()]} · ${dois(d.getHours())}:${dois(d.getMinutes())}`;
}

/** O tempo ativo, como o cartão o diz: segundos abaixo de um minuto, e nunca zero. */
export function minutosLidos(ms: number): string {
  const seg = Math.max(1, Math.round(ms / 1000));
  if (seg < 60) return `${seg} s`;
  const min = Math.max(1, Math.round(ms / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const resto = min % 60;
  return resto ? `${h} h ${dois(resto)}` : `${h} h`;
}

/** "p. 201 → 205": onde a sessão começou e onde parou (RN-03.2). */
export function trechoLido(inicio: number | null, fim: number | null): string | null {
  if (inicio === null) return null;
  return fim === null || fim === inicio ? `p. ${inicio}` : `p. ${inicio} → ${fim}`;
}

/** O que a placa dos Ajustes anuncia na mesa: a etiqueta e o estado das duas chaves (RN-DS.12). */
export function rotuloDosAjustes(a: AjustesDaMesa): string {
  const inicio = a.inicioManual ? 'à mão' : 'automático';
  const comentario = a.pedirComentario ? 'ligado' : 'desligado';
  return `Ajustes. Início da sessão ${inicio}; comentário ao encerrar ${comentario}.`;
}
