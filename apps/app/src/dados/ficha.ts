import { type FichaDoArquivo, lerFichaDoEpub } from '@bookworm/core';
import { and, eq, or } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { File } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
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

/** Quanto a digitação para antes de a ficha ir ao banco. */
const GRAVAR_EM_MS = 400;

function gravarFicha(obraId: string, mudanca: MudancaNaFicha): void {
  db.insert(ficha)
    .values({ obraId, ...mudanca })
    .onConflictDoUpdate({ target: ficha.obraId, set: mudanca })
    .run();
}

/**
 * A ficha da obra e como mudá-la. Lê uma vez, na hora. Quem digita vê o próprio texto na hora;
 * o banco recebe as mudanças juntas quando a digitação para, e o que faltar ao sair da tela.
 */
export function useFicha(obraId: string): [Ficha, (mudanca: MudancaNaFicha) => void] {
  const [atual, setAtual] = useState<Ficha>(
    () => db.select().from(ficha).where(eq(ficha.obraId, obraId)).get() ?? emBranco(obraId)
  );
  const pendente = useRef<MudancaNaFicha | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const descarregar = useRef(() => {});
  descarregar.current = () => {
    if (espera.current) clearTimeout(espera.current);
    espera.current = null;
    if (pendente.current) gravarFicha(obraId, pendente.current);
    pendente.current = null;
  };
  useEffect(() => () => descarregar.current(), []);
  const mudar = (mudanca: MudancaNaFicha) => {
    pendente.current = { ...pendente.current, ...mudanca };
    if (espera.current) clearTimeout(espera.current);
    espera.current = setTimeout(() => descarregar.current(), GRAVAR_EM_MS);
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
/** O que cada arquivo diz sobre si não muda: lido uma vez por caminho. */
const fichasDosArquivos = new Map<string, FichaDoArquivo | null>();

export function useFichaDoArquivo({
  formato,
  caminho,
}: Pick<Obra, 'formato' | 'caminho'>): FichaDoArquivo | null | undefined {
  const [lida, setLida] = useState<FichaDoArquivo | null | undefined>(() =>
    formato === 'epub' ? fichasDosArquivos.get(caminho) : null
  );
  useEffect(() => {
    if (formato !== 'epub' || fichasDosArquivos.has(caminho)) return;
    let viva = true;
    const guardar = (f: FichaDoArquivo | null) => {
      fichasDosArquivos.set(caminho, f);
      if (viva) setLida(f);
    };
    new File(caminho)
      .bytes()
      .then((bytes) => guardar(lerFichaDoEpub(bytes)))
      .catch(() => viva && setLida(null)); // falha de leitura não fica guardada
    return () => {
      viva = false;
    };
  }, [formato, caminho]);
  return lida;
}
