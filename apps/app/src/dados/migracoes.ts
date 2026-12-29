import type { SQLiteDatabase } from 'expo-sqlite';

// Migrações em SQL, aplicadas em ordem e marcadas em `PRAGMA user_version`. Uma migração
// publicada nunca é editada: mudança de esquema entra como item novo no fim da lista.
export const MIGRACOES: readonly string[] = [
  `
  CREATE TABLE obra (
    id TEXT PRIMARY KEY NOT NULL,
    titulo TEXT NOT NULL,
    autor TEXT,
    idioma TEXT,
    formato TEXT NOT NULL CHECK (formato IN ('epub', 'pdf')),
    origem TEXT NOT NULL CHECK (origem IN ('importada', 'dominio_publico')),
    chave_acervo TEXT UNIQUE,
    nome_arquivo TEXT NOT NULL,
    caminho TEXT NOT NULL,
    tamanho INTEGER NOT NULL,
    estado TEXT NOT NULL DEFAULT 'quero_ler'
      CHECK (estado IN ('quero_ler', 'lendo', 'em_pausa', 'concluido', 'abandonado')),
    importado_em INTEGER NOT NULL,
    aberto_em INTEGER,
    locator TEXT,
    progresso REAL NOT NULL DEFAULT 0,
    total_caracteres INTEGER
  );
  CREATE TABLE indice_caracteres (
    obra_id TEXT NOT NULL REFERENCES obra(id) ON DELETE CASCADE,
    ordem INTEGER NOT NULL,
    href TEXT NOT NULL,
    inicio INTEGER NOT NULL,
    caracteres INTEGER NOT NULL,
    incluido INTEGER NOT NULL,
    PRIMARY KEY (obra_id, ordem)
  );
  `,
  `
  CREATE TABLE preferencias_leitura (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
    dados TEXT NOT NULL,
    atualizado_em INTEGER NOT NULL
  );
  `,
  `
  CREATE TABLE parede (
    id TEXT PRIMARY KEY NOT NULL,
    nome TEXT NOT NULL,
    cor TEXT NOT NULL
      CHECK (cor IN ('mesa', 'vinho', 'prussia', 'terra', 'grafite')),
    criada_em INTEGER NOT NULL
  );
  CREATE TABLE parede_obra (
    parede_id TEXT NOT NULL REFERENCES parede(id) ON DELETE CASCADE,
    obra_id TEXT NOT NULL REFERENCES obra(id) ON DELETE CASCADE,
    PRIMARY KEY (parede_id, obra_id)
  );
  `,
  `
  ALTER TABLE parede ADD COLUMN favorita INTEGER NOT NULL DEFAULT 0;
  `,
  `
  ALTER TABLE obra ADD COLUMN capa TEXT;
  ALTER TABLE obra ADD COLUMN capa_escolhida TEXT NOT NULL DEFAULT 'gerada'
    CHECK (capa_escolhida IN ('arquivo', 'gerada'));
  `,
  `
  ALTER TABLE obra ADD COLUMN cor_capa TEXT;
  `,
  // O CHECK de uma coluna não muda no SQLite: a escolha passa para uma coluna nova, que aceita a
  // imagem da leitora, e a antiga sai.
  `
  ALTER TABLE obra ADD COLUMN capa_propria TEXT;
  ALTER TABLE obra ADD COLUMN capa_nova TEXT NOT NULL DEFAULT 'gerada'
    CHECK (capa_nova IN ('arquivo', 'gerada', 'propria'));
  UPDATE obra SET capa_nova = capa_escolhida;
  ALTER TABLE obra DROP COLUMN capa_escolhida;
  ALTER TABLE obra RENAME COLUMN capa_nova TO capa_escolhida;
  `,
  `
  CREATE TABLE ficha (
    obra_id TEXT PRIMARY KEY NOT NULL REFERENCES obra(id) ON DELETE CASCADE,
    genero TEXT,
    resumo TEXT,
    ano TEXT,
    edicao TEXT,
    daria TEXT,
    carta TEXT,
    carta_em INTEGER,
    carta_lacrada INTEGER NOT NULL DEFAULT 0,
    depois TEXT,
    resenha TEXT,
    resenha_limpa_em INTEGER,
    resenha_pagina INTEGER
  );
  CREATE TABLE ligacao (
    obra_id TEXT NOT NULL REFERENCES obra(id) ON DELETE CASCADE,
    outra_id TEXT NOT NULL REFERENCES obra(id) ON DELETE CASCADE,
    PRIMARY KEY (obra_id, outra_id)
  );
  `,
  `
  CREATE TABLE destaque (
    id TEXT PRIMARY KEY NOT NULL,
    obra_id TEXT NOT NULL REFERENCES obra(id) ON DELETE CASCADE,
    cor TEXT NOT NULL CHECK (cor IN ('ambar', 'oliva', 'tinta', 'carmim')),
    trecho TEXT NOT NULL,
    nota TEXT,
    locator TEXT NOT NULL,
    criado_em INTEGER NOT NULL,
    atualizado_em INTEGER NOT NULL
  );
  CREATE INDEX destaque_da_obra ON destaque (obra_id);
  CREATE TABLE consulta_dicionario (
    id TEXT PRIMARY KEY NOT NULL,
    obra_id TEXT NOT NULL REFERENCES obra(id) ON DELETE CASCADE,
    palavra TEXT NOT NULL,
    locator TEXT NOT NULL,
    consultada_em INTEGER NOT NULL
  );
  CREATE INDEX consulta_da_obra ON consulta_dicionario (obra_id);
  `,
  // A tabela nasceu aceitando só a linha 1, e as predefinições (linha 2) e o estojo (linha 3)
  // eram recusados. O CHECK de uma coluna não muda no SQLite: a tabela é refeita.
  `
  CREATE TABLE preferencias_nova (
    id INTEGER PRIMARY KEY NOT NULL,
    dados TEXT NOT NULL,
    atualizado_em INTEGER NOT NULL
  );
  INSERT INTO preferencias_nova SELECT id, dados, atualizado_em FROM preferencias_leitura;
  DROP TABLE preferencias_leitura;
  ALTER TABLE preferencias_nova RENAME TO preferencias_leitura;
  `,
  // RN-03.5, RN-TEL.1: a sessão de leitura. Sem fim é a sessão em curso (ou órfã, ao reabrir o
  // app); o humor e o comentário (RN-03.33) são da leitora e ficam fora de qualquer métrica.
  `
  CREATE TABLE sessao (
    id TEXT PRIMARY KEY NOT NULL,
    obra_id TEXT NOT NULL REFERENCES obra(id) ON DELETE CASCADE,
    dia TEXT NOT NULL,
    iniciada_em INTEGER NOT NULL,
    encerrada_em INTEGER,
    tempo_ativo_ms INTEGER NOT NULL DEFAULT 0,
    curta INTEGER NOT NULL DEFAULT 1,
    motivo TEXT CHECK (motivo IN ('saida', 'encerrar', 'timeout', 'troca', 'virada', 'orfa')),
    pagina_inicio INTEGER,
    pagina_fim INTEGER,
    humor TEXT CHECK (humor IN ('absorto', 'tranquilo', 'disperso', 'cansado', 'emocionado')),
    comentario TEXT,
    comentado_em INTEGER
  );
  CREATE INDEX sessao_da_obra ON sessao (obra_id, iniciada_em);
  `,
];

export function migrar(banco: SQLiteDatabase): void {
  const linha = banco.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  const atual = linha?.user_version ?? 0;
  for (let versao = atual; versao < MIGRACOES.length; versao++) {
    banco.withTransactionSync(() => {
      banco.execSync(MIGRACOES[versao] ?? '');
      banco.execSync(`PRAGMA user_version = ${versao + 1}`);
    });
  }
}
