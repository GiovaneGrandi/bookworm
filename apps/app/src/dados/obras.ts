import {
  abrirNoLeitor,
  aoIniciarSessao,
  type IndiceEpub,
  obraComMesmoArquivo,
  porEmPausa,
  removerDasLeituras,
} from '@bookworm/core';
import { desc, eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { File } from 'expo-file-system';
import type { EscolhaDeCapa, NomeDeCorDeCapa } from '../estante';
import { db } from './banco';
import { indiceCaracteres, type NovaObra, type Obra, obra } from './schema';

/** Todas as obras, ao vivo: a mesa e a gaveta re-renderizam quando o banco muda. */
export function useObras(): Obra[] {
  const { data } = useLiveQuery(db.select().from(obra).orderBy(desc(obra.importadoEm)));
  return data ?? [];
}

export function useObra(id: string): Obra | undefined {
  const { data } = useLiveQuery(db.select().from(obra).where(eq(obra.id, id)), [id]);
  return data?.[0];
}

/** Grava a obra e o seu índice numa transação só (RN-ST.8: o índice nasce na importação). */
export function inserirObra(nova: NovaObra, indice: IndiceEpub | null): void {
  db.transaction((tx) => {
    tx.insert(obra).values(nova).run();
    if (indice) {
      const linhas = indice.recursos.map((r, ordem) => ({ obraId: nova.id, ordem, ...r }));
      // Em lotes, para não estourar o limite de variáveis do SQLite.
      for (let i = 0; i < linhas.length; i += 100) {
        tx.insert(indiceCaracteres)
          .values(linhas.slice(i, i + 100))
          .run();
      }
    }
  });
}

/** A obra que já tem um arquivo com este nome e extensão, se houver (sem cópias repetidas). */
export function obraComArquivo(nomeArquivo: string): Obra | undefined {
  return obraComMesmoArquivo(db.select().from(obra).all(), nomeArquivo);
}

function salvar(o: Obra) {
  db.update(obra).set({ estado: o.estado, abertoEm: o.abertoEm }).where(eq(obra.id, o.id)).run();
}

function buscar(id: string): Obra {
  const o = db.select().from(obra).where(eq(obra.id, id)).get();
  if (!o) throw new Error(`Obra ${id} não existe.`);
  return o;
}

/** Abrir no leitor não é ler (RN-03.5): só o livro já em leitura sobe para o alto da mesa. */
export function marcarAberta(id: string): void {
  salvar(abrirNoLeitor(buscar(id), Date.now()));
}

/** A sessão começou: a obra quero ler ou em pausa vai a "lendo" e pousa na mesa (RN-02.6). */
export function marcarLendo(id: string): void {
  salvar(aoIniciarSessao(buscar(id), Date.now()));
}

export function pausar(id: string): void {
  salvar(porEmPausa(buscar(id)));
}

/** Aberto sem querer: volta a "Quero ler" e sai da mesa, guardando onde parou. */
export function removerDasLeiturasAtuais(id: string): void {
  salvar(removerDasLeituras(buscar(id)));
}

/** A capa que a leitora escolheu, na bandeja ou na estante, entre as que o livro já tem. */
export function escolherCapa(id: string, capaEscolhida: EscolhaDeCapa): void {
  db.update(obra).set({ capaEscolhida }).where(eq(obra.id, id)).run();
}

/** Põe à mostra a imagem que a leitora subiu e apaga a que ela tinha subido antes. */
export function usarCapaPropria(id: string, uri: string): void {
  const anterior = buscar(id).capaPropria;
  db.update(obra).set({ capaPropria: uri, capaEscolhida: 'propria' }).where(eq(obra.id, id)).run();
  apagarArquivos([anterior]);
}

/** A leitora corrige o que o arquivo trouxe errado. Sem título não fica: vale o anterior. */
export function corrigirObra(id: string, campo: 'titulo' | 'autor', texto: string): void {
  const limpo = texto.replace(/\s+/g, ' ').trim();
  if (campo === 'autor') {
    db.update(obra)
      .set({ autor: limpo || null })
      .where(eq(obra.id, id))
      .run();
  } else if (limpo) {
    db.update(obra).set({ titulo: limpo }).where(eq(obra.id, id)).run();
  }
}

/** A cor da capa desenhada pelo app; null devolve a sorteada. */
export function pintarCapa(id: string, corCapa: NomeDeCorDeCapa | null): void {
  db.update(obra).set({ corCapa }).where(eq(obra.id, id)).run();
}

/** Tirar da gaveta: some a obra, o índice (em cascata), o arquivo copiado e a capa. */
export function tirarDaGaveta(id: string): void {
  const o = buscar(id);
  db.delete(obra).where(eq(obra.id, id)).run();
  apagarArquivos([o.caminho, o.capa, o.capaPropria]);
}

function apagarArquivos(uris: (string | null)[]) {
  try {
    for (const uri of uris) {
      if (!uri) continue;
      const arquivo = new File(uri);
      if (arquivo.exists) arquivo.delete();
    }
  } catch {
    // O registro já mudou; um arquivo órfão não impede a operação.
  }
}
