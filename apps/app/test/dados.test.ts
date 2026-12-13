import { CORES_DE_GRIFO, HUMORES } from '@bookworm/core';
import { getTableConfig } from 'drizzle-orm/sqlite-core';
import { describe, expect, it } from 'vitest';
import { MIGRACOES } from '../src/dados/migracoes';
import {
  consultaDicionario,
  destaque,
  ficha,
  indiceCaracteres,
  ligacao,
  obra,
  parede,
  paredeObra,
  preferenciasLeitura,
  sessao,
} from '../src/dados/schema';

/** Colunas de cada CREATE TABLE das migrações, na ordem declarada. */
function colunasDasMigracoes(): Map<string, string[]> {
  const tabelas = new Map<string, string[]>();
  for (const sql of MIGRACOES) {
    for (const m of sql.matchAll(/CREATE TABLE (\w+) \(([\s\S]*?)\n\s*\);/g)) {
      const colunas = (m[2] ?? '')
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => /^[a-z_]+ (TEXT|INTEGER|REAL)/.test(l))
        .map((l) => l.split(' ')[0] ?? '');
      tabelas.set(m[1] ?? '', colunas);
    }
    for (const m of sql.matchAll(/ALTER TABLE (\w+) ADD COLUMN (\w+)/g)) {
      tabelas.get(m[1] ?? '')?.push(m[2] ?? '');
    }
    for (const m of sql.matchAll(/ALTER TABLE (\w+) DROP COLUMN (\w+)/g)) {
      const colunas = tabelas.get(m[1] ?? '') ?? [];
      colunas.splice(colunas.indexOf(m[2] ?? ''), 1);
    }
    for (const m of sql.matchAll(/ALTER TABLE (\w+) RENAME COLUMN (\w+) TO (\w+)/g)) {
      const colunas = tabelas.get(m[1] ?? '') ?? [];
      colunas[colunas.indexOf(m[2] ?? '')] = m[3] ?? '';
    }
  }
  return tabelas;
}

describe('o esquema Drizzle e as migrações SQL descrevem o mesmo banco', () => {
  const migradas = colunasDasMigracoes();

  for (const tabela of [
    obra,
    indiceCaracteres,
    preferenciasLeitura,
    parede,
    paredeObra,
    ficha,
    ligacao,
    destaque,
    consultaDicionario,
    sessao,
  ]) {
    const { name, columns } = getTableConfig(tabela);
    it(`${name}: mesmas colunas`, () => {
      expect(migradas.get(name)?.sort()).toEqual(columns.map((c) => c.name).sort());
    });
  }
});

describe('paredes próprias (fichário)', () => {
  const sql = MIGRACOES.join('\n');
  it('a cor da parede só aceita as tintas do núcleo', () => {
    expect(sql).toMatch(
      /cor TEXT NOT NULL[\s\S]*CHECK \(cor IN \('mesa', 'vinho', 'prussia', 'terra', 'grafite'\)\)/
    );
  });
  it('a favorita nasce desmarcada', () => {
    expect(sql).toMatch(/ALTER TABLE parede ADD COLUMN favorita INTEGER NOT NULL DEFAULT 0/);
  });
  it('tirar a obra ou a parede leva junto o vínculo, nunca o livro', () => {
    expect(sql).toMatch(/parede_id TEXT NOT NULL REFERENCES parede\(id\) ON DELETE CASCADE/);
    expect(sql).toMatch(/obra_id TEXT NOT NULL REFERENCES obra\(id\) ON DELETE CASCADE/);
  });
});

describe('capa própria', () => {
  it('a escolha aceita a imagem da leitora, e as escolhas já feitas são copiadas', () => {
    const sql = MIGRACOES.join('\n');
    expect(sql).toMatch(/CHECK \(capa_nova IN \('arquivo', 'gerada', 'propria'\)\)/);
    expect(sql).toMatch(/UPDATE obra SET capa_nova = capa_escolhida/);
  });
});

describe('grifos e consultas do leitor (RN-02.18 a RN-02.22)', () => {
  const sql = MIGRACOES.join('\n');
  it('a cor do grifo só aceita os quatro marca-textos do núcleo', () => {
    const cores = CORES_DE_GRIFO.map((c) => `'${c}'`).join(', ');
    expect(sql).toContain(`cor TEXT NOT NULL CHECK (cor IN (${cores}))`);
  });
  it('apagar o livro apaga os grifos e as consultas dele', () => {
    for (const tabela of ['destaque', 'consulta_dicionario']) {
      const criacao = sql.split(`CREATE TABLE ${tabela} (`)[1]?.split(');')[0];
      expect(criacao).toMatch(/obra_id TEXT NOT NULL REFERENCES obra\(id\) ON DELETE CASCADE/);
    }
  });
});

describe('sessões de leitura e o comentário ao fim (RN-03.33)', () => {
  const sql = MIGRACOES.join('\n');
  const criacao = sql.split('CREATE TABLE sessao (')[1]?.split(');')[0] ?? '';
  it('o humor só aceita as cinco palavras do núcleo, ou nada', () => {
    const palavras = HUMORES.map((h) => `'${h}'`).join(', ');
    expect(criacao).toContain(`humor TEXT CHECK (humor IN (${palavras}))`);
  });
  it('apagar o livro apaga as sessões dele', () => {
    expect(criacao).toMatch(/obra_id TEXT NOT NULL REFERENCES obra\(id\) ON DELETE CASCADE/);
  });
  it('a sessão em curso não tem fim: é o que marca a órfã ao reabrir o app', () => {
    expect(criacao).toMatch(/encerrada_em INTEGER,/);
  });
});
