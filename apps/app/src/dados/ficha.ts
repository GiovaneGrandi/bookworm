import { type FichaDoArquivo, lerFichaDoEpub } from '@bookworm/core';
import { and, eq, or } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { File } from 'expo-file-system';
import { useEffect, useState } from 'react';
import { db } from './banco';
import { type Ficha, ficha, ligacao, type Obra } from './schema';

export type MudancaNaFicha = Partial<Omit<Ficha, 'obraId'>>;

function emBranco(obraId: string): Ficha {
  return {
    obraId,
    genero: null,
    resumo: null,
    ano: null,
    edicao: null,
    daria: null,
    carta: null,
    cartaEm: null,
    cartaLacrada: false,
    depois: null,
    resenha: null,
    resenhaLimpaEm: null,
    resenhaPagina: null,
  };
}

/**
 * A ficha da obra e como mudá-la. Lê uma vez, na hora, e escreve a cada mudança: quem digita vê
 * o próprio texto, sem esperar a volta do banco.
 */
export function useFicha(obraId: string): [Ficha, (mudanca: MudancaNaFicha) => void] {
  const [atual, setAtual] = useState<Ficha>(
    () => db.select().from(ficha).where(eq(ficha.obraId, obraId)).get() ?? emBranco(obraId)
  );
  const mudar = (mudanca: MudancaNaFicha) => {
    db.insert(ficha)
      .values({ obraId, ...mudanca })
      .onConflictDoUpdate({ target: ficha.obraId, set: mudanca })
      .run();
    setAtual((f) => ({ ...f, ...mudanca }));
  };
  return [atual, mudar];
}

const emOrdem = (a: string, b: string) =>
  a < b ? { obraId: a, outraId: b } : { obraId: b, outraId: a };

/** Os ids dos livros ligados a este ("Ver também"), ao vivo. */
export function useLigacoes(obraId: string): string[] {
  const { data } = useLiveQuery(
    db
      .select()
      .from(ligacao)
      .where(or(eq(ligacao.obraId, obraId), eq(ligacao.outraId, obraId))),
    [obraId]
  );
  return (data ?? []).map((l) => (l.obraId === obraId ? l.outraId : l.obraId));
}

export function ligar(a: string, b: string): void {
  db.insert(ligacao).values(emOrdem(a, b)).onConflictDoNothing().run();
}

export function desligar(a: string, b: string): void {
  const par = emOrdem(a, b);
  db.delete(ligacao)
    .where(and(eq(ligacao.obraId, par.obraId), eq(ligacao.outraId, par.outraId)))
    .run();
}

/**
 * O que o arquivo diz sobre si, lido do próprio EPUB guardado no app: vale também para quem foi
 * importado antes de existir a ficha. undefined enquanto lê; null se não há o que ler.
 */
export function useFichaDoArquivo({
  formato,
  caminho,
}: Pick<Obra, 'formato' | 'caminho'>): FichaDoArquivo | null | undefined {
  const [lida, setLida] = useState<FichaDoArquivo | null | undefined>(
    formato === 'epub' ? undefined : null
  );
  useEffect(() => {
    if (formato !== 'epub') return;
    let viva = true;
    new File(caminho)
      .bytes()
      .then((bytes) => viva && setLida(lerFichaDoEpub(bytes)))
      .catch(() => viva && setLida(null));
    return () => {
      viva = false;
    };
  }, [formato, caminho]);
  return lida;
}
