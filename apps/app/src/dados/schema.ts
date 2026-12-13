import type {
  CorDeGrifo,
  CorDeParede,
  EstadoObra,
  Formato,
  Humor,
  MotivoDoFim,
} from '@bookworm/core';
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

/** O que a leitora escreve na ficha do livro (Info). Só dela; nada aqui sai do aparelho. */
export const ficha = sqliteTable('ficha', {
  obraId: text('obra_id')
    .primaryKey()
    .references(() => obra.id, { onDelete: 'cascade' }),
  genero: text('genero'),
  /** "Em uma linha": o livro nas palavras dela. */
  resumo: text('resumo'),
  /** O ano da obra, que o arquivo não sabe; texto livre ("1899", "por volta de 1900"). */
  ano: text('ano'),
  edicao: text('edicao'),
  /** "Eu daria a": só aparece depois de lido. */
  daria: text('daria'),
  /** A primeira impressão, guardada no envelope. */
  carta: text('carta'),
  cartaEm: integer('carta_em'),
  cartaLacrada: integer('carta_lacrada', { mode: 'boolean' }).notNull().default(false),
  /** "E agora, no fim?": a resposta à carta, depois de lido. */
  depois: text('depois'),
  resenha: text('resenha'),
  /** Quando foi passada a limpo e em que página ela estava; null enquanto é rascunho. */
  resenhaLimpaEm: integer('resenha_limpa_em'),
  resenhaPagina: integer('resenha_pagina'),
});

/** "Ver também": dois livros ligados. Vale nos dois sentidos, numa linha só (ids em ordem). */
export const ligacao = sqliteTable(
  'ligacao',
  {
    obraId: text('obra_id')
      .notNull()
      .references(() => obra.id, { onDelete: 'cascade' }),
    outraId: text('outra_id')
      .notNull()
      .references(() => obra.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.obraId, t.outraId] })]
);

/** Um trecho grifado (RN-02.18), com a nota a lápis se houver. Só da leitora. */
export const destaque = sqliteTable('destaque', {
  id: text('id').primaryKey(), // ULID
  obraId: text('obra_id')
    .notNull()
    .references(() => obra.id, { onDelete: 'cascade' }),
  cor: text('cor').$type<CorDeGrifo>().notNull(),
  trecho: text('trecho').notNull(),
  nota: text('nota'),
  /** Locator do Readium, serializado: o trecho com o texto em volta. */
  locator: text('locator').notNull(),
  criadoEm: integer('criado_em').notNull(),
  atualizadoEm: integer('atualizado_em').notNull(),
});

/** Uma palavra procurada no dicionário (RN-02.20), com o lugar em que ela estava. */
export const consultaDicionario = sqliteTable('consulta_dicionario', {
  id: text('id').primaryKey(), // ULID
  obraId: text('obra_id')
    .notNull()
    .references(() => obra.id, { onDelete: 'cascade' }),
  palavra: text('palavra').notNull(),
  locator: text('locator').notNull(),
  consultadaEm: integer('consultada_em').notNull(),
});

/** Uma sessão de leitura (RN-03.5, RN-TEL.1), com o comentário ao fim, se houver (RN-03.33). */
export const sessao = sqliteTable('sessao', {
  id: text('id').primaryKey(), // ULID
  obraId: text('obra_id')
    .notNull()
    .references(() => obra.id, { onDelete: 'cascade' }),
  /** O dia, no fuso da leitora, a que ela pertence (RN-03.6). */
  dia: text('dia').notNull(),
  iniciadaEm: integer('iniciada_em').notNull(),
  /** Null enquanto corre: ao reabrir o app, uma sessão sem fim é órfã. */
  encerradaEm: integer('encerrada_em'),
  tempoAtivoMs: integer('tempo_ativo_ms').notNull().default(0),
  curta: integer('curta', { mode: 'boolean' }).notNull().default(true),
  motivo: text('motivo').$type<MotivoDoFim>(),
  /** Página canônica onde começou e onde parou (RN-03.2). */
  paginaInicio: integer('pagina_inicio'),
  paginaFim: integer('pagina_fim'),
  humor: text('humor').$type<Humor>(),
  comentario: text('comentario'),
  comentadoEm: integer('comentado_em'),
});

export type Sessao = typeof sessao.$inferSelect;
export type Destaque = typeof destaque.$inferSelect;
export type ConsultaDicionario = typeof consultaDicionario.$inferSelect;
export type Ficha = typeof ficha.$inferSelect;
export type Obra = typeof obra.$inferSelect;
export type NovaObra = typeof obra.$inferInsert;
