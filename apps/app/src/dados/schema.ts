import type { CorDeParede, EstadoObra, Formato } from '@bookworm/core';
import { integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { EscolhaDeCapa, NomeDeCorDeCapa } from '../estante';

// Tudo local, em SQLite (Q8). A forma das tabelas acompanha `migracoes.ts`; mudar uma exige
// uma migração nova, nunca editar uma antiga.

export const obra = sqliteTable('obra', {
  id: text('id').primaryKey(), // ULID
  titulo: text('titulo').notNull(),
  autor: text('autor'),
  idioma: text('idioma'),
  formato: text('formato').$type<Formato>().notNull(),
  origem: text('origem').$type<'importada' | 'dominio_publico'>().notNull(),
  /** Qual livro do acervo embutido; null para arquivo importado. */
  chaveAcervo: text('chave_acervo').unique(),
  nomeArquivo: text('nome_arquivo').notNull(),
  /** URI do arquivo copiado para o diretório do app. */
  caminho: text('caminho').notNull(),
  tamanho: integer('tamanho').notNull(),
  estado: text('estado').$type<EstadoObra>().notNull().default('quero_ler'),
  importadoEm: integer('importado_em').notNull(),
  abertoEm: integer('aberto_em'),
  /** Locator do Readium, serializado (E3). */
  locator: text('locator'),
  progresso: real('progresso').notNull().default(0),
  /** Total de caracteres do conteúdo principal (RN-02.10); null para PDF (Q5). */
  totalCaracteres: integer('total_caracteres'),
  /** URI da imagem de capa que veio no arquivo, copiada para o app; null se não veio. */
  capa: text('capa'),
  /** URI da imagem que a leitora subiu para capa, copiada para o app; null se não subiu. */
  capaPropria: text('capa_propria'),
  /** Qual capa a leitora escolheu: a do arquivo, a desenhada pelo app ou a imagem dela. */
  capaEscolhida: text('capa_escolhida').$type<EscolhaDeCapa>().notNull().default('gerada'),
  /** A cor que a leitora deu à capa desenhada pelo app; null fica com a sorteada pelo id. */
  corCapa: text('cor_capa').$type<NomeDeCorDeCapa>(),
});

/** Índice de caracteres por recurso da espinha, gerado uma vez na importação (RN-ST.8). */
export const indiceCaracteres = sqliteTable(
  'indice_caracteres',
  {
    obraId: text('obra_id')
      .notNull()
      .references(() => obra.id, { onDelete: 'cascade' }),
    ordem: integer('ordem').notNull(),
    href: text('href').notNull(),
    inicio: integer('inicio').notNull(),
    caracteres: integer('caracteres').notNull(),
    incluido: integer('incluido', { mode: 'boolean' }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.obraId, t.ordem] })]
);

/**
 * As preferências de leitura (RN-02.16): um registro só, por conta. Guardadas como JSON e lidas
 * por `normalizarPreferencias`, para que um valor inválido nunca quebre o leitor.
 */
export const preferenciasLeitura = sqliteTable('preferencias_leitura', {
  id: integer('id').primaryKey(),
  dados: text('dados').notNull(),
  atualizadoEm: integer('atualizado_em').notNull(),
});

/** As paredes próprias da estante (fichário): nome, tinta e os livros pendurados nelas. */
export const parede = sqliteTable('parede', {
  id: text('id').primaryKey(), // ULID
  nome: text('nome').notNull(),
  cor: text('cor').$type<CorDeParede>().notNull(),
  criadaEm: integer('criada_em').notNull(),
  /** A parede que abre quando se entra na estante pelo menu; só uma por vez. */
  favorita: integer('favorita', { mode: 'boolean' }).notNull().default(false),
});

export const paredeObra = sqliteTable(
  'parede_obra',
  {
    paredeId: text('parede_id')
      .notNull()
      .references(() => parede.id, { onDelete: 'cascade' }),
    obraId: text('obra_id')
      .notNull()
      .references(() => obra.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.paredeId, t.obraId] })]
);

export type Obra = typeof obra.$inferSelect;
export type NovaObra = typeof obra.$inferInsert;
