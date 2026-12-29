import { aparaNota, type CorDeGrifo, gerarUlid, posicaoEmCaracteres } from '@bookworm/core';
import { and, asc, eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import type { Locator } from 'react-native-readium';
import { db } from './banco';
import { lerLocator } from './leitura';
import { type ConsultaDicionario, consultaDicionario, type Destaque, destaque } from './schema';

// Grifos, notas e consultas do leitor (RN-02.18 a RN-02.22). Só da leitora; nada sai do aparelho.

const NENHUM: never[] = [];

/** Os grifos do livro, ao vivo, do mais antigo ao mais novo. */
export function useGrifos(obraId: string): Destaque[] {
  const { data } = useLiveQuery(
    db.select().from(destaque).where(eq(destaque.obraId, obraId)).orderBy(asc(destaque.criadoEm)),
    [obraId]
  );
  return data ?? NENHUM;
}

/** Os grifos na ordem do livro, cada um com o lugar e a posição em caracteres (null no PDF). */
export function grifosEmOrdem(
  grifos: readonly Destaque[],
  indice: Parameters<typeof posicaoEmCaracteres>[0] | null
): { grifo: Destaque; locator: Locator | undefined; posicao: number | null }[] {
  return grifos
    .map((grifo) => {
      const locator = lerLocator(grifo.locator);
      const posicao =
        locator && indice
          ? posicaoEmCaracteres(indice, locator.href, locator.locations?.progression ?? 0)
          : null;
      return { grifo, locator, posicao };
    })
    .sort((a, b) => (a.posicao ?? 0) - (b.posicao ?? 0));
}

export function grifar(
  obraId: string,
  grifo: { trecho: string; locator: Locator; cor: CorDeGrifo; nota?: string | null }
): string {
  const agora = Date.now();
  const id = gerarUlid(agora, Math.random);
  db.insert(destaque)
    .values({
      id,
      obraId,
      cor: grifo.cor,
      trecho: grifo.trecho,
      nota: grifo.nota ? aparaNota(grifo.nota) : null,
      locator: JSON.stringify(grifo.locator),
      criadoEm: agora,
      atualizadoEm: agora,
    })
    .run();
  return id;
}

export function mudarGrifo(id: string, mudanca: { cor?: CorDeGrifo; nota?: string }): void {
  const { cor, nota } = mudanca;
  db.update(destaque)
    .set({
      ...(cor ? { cor } : {}),
      ...(nota !== undefined ? { nota: aparaNota(nota) } : {}),
      atualizadoEm: Date.now(),
    })
    .where(eq(destaque.id, id))
    .run();
}

export function apagarGrifo(id: string): void {
  db.delete(destaque).where(eq(destaque.id, id)).run();
}

/** As palavras já procuradas neste livro, ao vivo. */
export function useConsultas(obraId: string): ConsultaDicionario[] {
  const { data } = useLiveQuery(
    db.select().from(consultaDicionario).where(eq(consultaDicionario.obraId, obraId)),
    [obraId]
  );
  return data ?? NENHUM;
}

/** Guarda a consulta; a mesma palavra no mesmo lugar só atualiza a data. */
export function registrarConsulta(obraId: string, palavra: string, locator: Locator): void {
  const agora = Date.now();
  const onde = JSON.stringify(locator);
  const ja = db
    .select()
    .from(consultaDicionario)
    .where(and(eq(consultaDicionario.obraId, obraId), eq(consultaDicionario.locator, onde)))
    .get();
  if (ja) {
    db.update(consultaDicionario)
      .set({ consultadaEm: agora })
      .where(eq(consultaDicionario.id, ja.id))
      .run();
    return;
  }
  db.insert(consultaDicionario)
    .values({
      id: gerarUlid(agora, Math.random),
      obraId,
      palavra,
      locator: onde,
      consultadaEm: agora,
    })
    .run();
}
