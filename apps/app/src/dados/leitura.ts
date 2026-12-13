import {
  type AjustesDaMesa,
  type EstudosPorObra,
  gerarUlid,
  limparNomeDePredefinicao,
  normalizarAjustesDaMesa,
  normalizarEstojo,
  normalizarEstudos,
  normalizarPredefinicoes,
  normalizarPreferencias,
  type Predefinicao,
  type PreferenciasDoEstojo,
  type PreferenciasLeitura,
  progressoPercentual,
  type RecursoIndice,
} from '@bookworm/core';
import { asc, eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import type { Locator } from 'react-native-readium';
import { db } from './banco';
import { indiceCaracteres, obra, preferenciasLeitura } from './schema';

/** As preferências de leitura, ao vivo: o leitor e a mesa (RN-DV.6) leem o mesmo registro. */
export function usePreferencias(): PreferenciasLeitura {
  const { data } = useLiveQuery(
    db.select().from(preferenciasLeitura).where(eq(preferenciasLeitura.id, 1))
  );
  const linha = data?.[0];
  return normalizarPreferencias(linha ? lerJson(linha.dados) : null);
}

function lerJson(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

export function salvarPreferencias(p: PreferenciasLeitura): void {
  gravarLinha(LINHA_DAS_PREFERENCIAS, p);
}

// A mesma tabela guarda, numa segunda linha, as predefinições da leitora: são preferências
// também, e assim nenhuma migração nova é preciso.
const LINHA_DAS_PREFERENCIAS = 1;
const LINHA_DAS_PREDEFINICOES = 2;
const LINHA_DO_ESTOJO = 3;
// O modo estudo, por obra (RN-02.29): só a preferência, nunca texto traduzido (RN-02.37).
const LINHA_DO_ESTUDO = 4;
// Os ajustes da mesa: início manual da sessão (RN-03.5d) e comentário ao fim (RN-03.33a).
const LINHA_DA_MESA = 5;

function gravarLinha(id: number, valor: unknown): void {
  const dados = JSON.stringify(valor);
  const agora = Date.now();
  db.insert(preferenciasLeitura)
    .values({ id, dados, atualizadoEm: agora })
    .onConflictDoUpdate({ target: preferenciasLeitura.id, set: { dados, atualizadoEm: agora } })
    .run();
}

/** As predefinições guardadas pela leitora, ao vivo (as de fábrica não moram no banco). */
export function usePredefinicoes(): Predefinicao[] {
  const { data } = useLiveQuery(
    db.select().from(preferenciasLeitura).where(eq(preferenciasLeitura.id, LINHA_DAS_PREDEFINICOES))
  );
  const linha = data?.[0];
  return normalizarPredefinicoes(linha ? lerJson(linha.dados) : null);
}

/** Guarda as preferências de agora com um nome. Devolve false se o nome não serve. */
export function guardarPredefinicao(
  atuais: Predefinicao[],
  nome: string,
  p: PreferenciasLeitura
): boolean {
  const limpo = limparNomeDePredefinicao(nome);
  if (!limpo) return false;
  const nova: Predefinicao = { id: gerarUlid(Date.now(), Math.random), nome: limpo, ajustes: p };
  gravarLinha(LINHA_DAS_PREDEFINICOES, [...atuais, nova]);
  return true;
}

export function tirarPredefinicao(atuais: Predefinicao[], id: string): void {
  gravarLinha(
    LINHA_DAS_PREDEFINICOES,
    atuais.filter((p) => p.id !== id)
  );
}

/** Os ajustes da mesa, ao vivo: o leitor e a tela de Ajustes leem o mesmo registro. */
export function useAjustesDaMesa(): AjustesDaMesa {
  const { data } = useLiveQuery(
    db.select().from(preferenciasLeitura).where(eq(preferenciasLeitura.id, LINHA_DA_MESA))
  );
  const linha = data?.[0];
  return normalizarAjustesDaMesa(linha ? lerJson(linha.dados) : null);
}

/** Lidos uma vez, sem esperar a consulta ao vivo: o leitor decide ao montar se abre travado. */
export function lerAjustesDaMesa(): AjustesDaMesa {
  const linha = db
    .select()
    .from(preferenciasLeitura)
    .where(eq(preferenciasLeitura.id, LINHA_DA_MESA))
    .get();
  return normalizarAjustesDaMesa(linha ? lerJson(linha.dados) : null);
}

export function mudarAjustesDaMesa(mudanca: Partial<AjustesDaMesa>): void {
  gravarLinha(LINHA_DA_MESA, { ...lerAjustesDaMesa(), ...mudanca });
}

/** O que o estojo lembra: o último idioma da tradução e se o guia já foi visto. */
export function lerEstojo(): PreferenciasDoEstojo {
  const linha = db
    .select()
    .from(preferenciasLeitura)
    .where(eq(preferenciasLeitura.id, LINHA_DO_ESTOJO))
    .get();
  return normalizarEstojo(linha ? lerJson(linha.dados) : null);
}

export function lembrarNoEstojo(mudanca: Partial<PreferenciasDoEstojo>): void {
  gravarLinha(LINHA_DO_ESTOJO, { ...lerEstojo(), ...mudanca });
}

/** O índice de caracteres da obra, como foi gravado na importação (RN-ST.8). */
/** Os ajustes do modo estudo de todas as obras, ao vivo. */
export function useEstudos(): EstudosPorObra {
  const { data } = useLiveQuery(
    db.select().from(preferenciasLeitura).where(eq(preferenciasLeitura.id, LINHA_DO_ESTUDO))
  );
  const linha = data?.[0];
  return normalizarEstudos(linha ? lerJson(linha.dados) : null);
}

export function salvarEstudos(estudos: EstudosPorObra): void {
  gravarLinha(LINHA_DO_ESTUDO, estudos);
}

export function carregarIndice(obraId: string): { recursos: RecursoIndice[]; total: number } {
  const recursos = db
    .select()
    .from(indiceCaracteres)
    .where(eq(indiceCaracteres.obraId, obraId))
    .orderBy(asc(indiceCaracteres.ordem))
    .all()
    .map(({ href, inicio, caracteres, incluido }) => ({ href, inicio, caracteres, incluido }));
  const ultimo = recursos[recursos.length - 1];
  return { recursos, total: ultimo ? ultimo.inicio + ultimo.caracteres : 0 };
}

export function lerLocator(texto: string | null): Locator | undefined {
  const bruto = texto ? lerJson(texto) : null;
  return bruto && typeof bruto === 'object' && 'href' in bruto ? (bruto as Locator) : undefined;
}

/**
 * Guarda a posição a cada mudança (RN-02.9) e o progresso: no EPUB, pelo índice de caracteres
 * (RN-02.10); no PDF, que entra como fotocópia sem índice (Q5), pela fração do próprio Readium.
 */
export function salvarPosicao(
  obraId: string,
  locator: Locator,
  indice: { recursos: RecursoIndice[]; total: number } | null
): number {
  const progresso =
    indice && indice.total > 0
      ? progressoPercentual(indice, locator.href, locator.locations?.progression ?? 0)
      : (locator.locations?.totalProgression ?? 0);
  db.update(obra)
    .set({ locator: JSON.stringify(locator), progresso })
    .where(eq(obra.id, obraId))
    .run();
  return progresso;
}
