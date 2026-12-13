import {
  type Humor,
  normalizarHumor,
  SESSAO_MINIMA_MS,
  type SessaoEncerrada,
} from '@bookworm/core';
import { and, desc, eq, isNotNull, isNull, or } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { db } from './banco';
import { type Sessao, sessao } from './schema';

// As sessões de leitura (RN-03.5, RN-TEL.1). Cada transição é gravada antes de valer (RN-TEL.2):
// a sessão nasce no banco ao iniciar, o tempo ativo é regravado a cada pausa, e o fim fecha a
// linha. Uma linha sem fim, ao reabrir o app, é de um processo que morreu: vira órfã.

export function abrirSessao(s: {
  id: string;
  obraId: string;
  dia: string;
  iniciadaEm: number;
  paginaInicio: number | null;
}): void {
  db.insert(sessao)
    .values({ ...s, paginaFim: s.paginaInicio, tempoAtivoMs: 0, curta: true })
    .run();
}

/** O tempo ativo até aqui e onde ela está: regravado nas pausas e ao virar a página. */
export function gravarAndamento(id: string, tempoAtivoMs: number, paginaFim: number | null): void {
  db.update(sessao)
    .set({
      tempoAtivoMs: Math.round(tempoAtivoMs),
      curta: tempoAtivoMs < SESSAO_MINIMA_MS,
      paginaFim,
    })
    .where(eq(sessao.id, id))
    .run();
}

export function fecharSessao(s: SessaoEncerrada, paginaFim: number | null): void {
  db.update(sessao)
    .set({
      encerradaEm: s.encerradaEm,
      tempoAtivoMs: Math.round(s.tempoAtivoMs), // o relógio monotônico tem frações de ms
      curta: s.curta,
      motivo: s.motivo,
      paginaFim,
    })
    .where(eq(sessao.id, s.id))
    .run();
}

/** Ao abrir o app: as sessões que ficaram sem fim encerram como órfãs, com o último tempo gravado. */
export function fecharOrfas(): void {
  const abertas = db.select().from(sessao).where(isNull(sessao.encerradaEm)).all();
  for (const s of abertas) {
    db.update(sessao)
      .set({ encerradaEm: s.iniciadaEm + s.tempoAtivoMs, motivo: 'orfa' })
      .where(eq(sessao.id, s.id))
      .run();
  }
}

/** RN-03.33: o humor e o texto, os dois opcionais. Texto vazio é nada. */
export function comentarSessao(id: string, humor: Humor | null, texto: string): void {
  const comentario = texto.trim() || null;
  const h = normalizarHumor(humor);
  db.update(sessao)
    .set({ humor: h, comentario, comentadoEm: h || comentario ? Date.now() : null })
    .where(eq(sessao.id, id))
    .run();
}

const NENHUMA: never[] = [];

/** A aba Leituras da ficha (RN-03.33c): as sessões comentadas do livro, da mais nova à mais antiga. */
export function useLeituras(obraId: string): Sessao[] {
  const { data } = useLiveQuery(
    db
      .select()
      .from(sessao)
      .where(
        and(
          eq(sessao.obraId, obraId),
          isNotNull(sessao.encerradaEm),
          or(isNotNull(sessao.humor), isNotNull(sessao.comentario))
        )
      )
      .orderBy(desc(sessao.iniciadaEm)),
    [obraId]
  );
  return data ?? NENHUMA;
}
