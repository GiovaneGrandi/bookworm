import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { lerFichaDoEpub } from '../src/indice/epub';
import { criarEpub } from './fixtures/epub';

const recursos = [{ id: 'c1', href: 'c1.xhtml', corpo: '<p>oi</p>' }];
const ficha = (maisMetadados: string) => lerFichaDoEpub(criarEpub({ recursos, maisMetadados }));

describe('o que o arquivo diz sobre si (Info do livro)', () => {
  it('lê os dados de uma edição de editora, no EPUB 3', () => {
    expect(
      ficha(`
        <dc:publisher>Editora Exemplo</dc:publisher>
        <dc:identifier>urn:isbn:978-85-0000-000-0</dc:identifier>
        <dc:description>&lt;p&gt;Uma relojoeira.&lt;/p&gt;&lt;p&gt;Um relógio &amp;amp; a chuva.&lt;/p&gt;</dc:description>
        <dc:contributor id="t">Tomás Arruda</dc:contributor>
        <meta property="role" refines="#t">trl</meta>
        <dc:contributor id="i">Lia Monforte</dc:contributor>
        <meta property="role" refines="#i">ill</meta>
        <meta property="belongs-to-collection" id="s">Marés</meta>
        <meta property="group-position" refines="#s">2</meta>`)
    ).toMatchObject({
      editora: 'Editora Exemplo',
      isbn: '978-85-0000-000-0',
      sinopse: 'Uma relojoeira. Um relógio & a chuva.',
      traducao: 'Tomás Arruda',
      ilustracao: 'Lia Monforte',
      serie: { nome: 'Marés', volume: '2' },
    });
  });

  it('lê o papel, o ISBN e a série como o EPUB 2 e o Calibre escrevem', () => {
    expect(
      ficha(`
        <dc:contributor opf:role="trl">Ana</dc:contributor>
        <dc:identifier opf:scheme="ISBN">8500000000</dc:identifier>
        <meta name="calibre:series" content="Marés"/>
        <meta name="calibre:series_index" content="2.0"/>`)
    ).toMatchObject({
      traducao: 'Ana',
      isbn: '8500000000',
      serie: { nome: 'Marés', volume: '2' },
    });
  });

  it('o que o arquivo não traz fica null, e um número qualquer não vira ISBN', () => {
    expect(ficha('<dc:identifier>1234567890</dc:identifier>')).toEqual({
      sinopse: null,
      assuntos: [],
      serie: null,
      traducao: null,
      ilustracao: null,
      editora: null,
      isbn: null,
      direitos: null,
      origem: null,
      data: null,
    });
  });

  it('arquivo quebrado devolve null em vez de lançar', () => {
    expect(lerFichaDoEpub(new Uint8Array([1, 2, 3]))).toBeNull();
  });

  it('Dom Casmurro, do acervo', () => {
    const f = lerFichaDoEpub(
      readFileSync(join(import.meta.dirname, '../../../apps/app/assets/acervo/dom-casmurro.epub'))
    );
    expect(f?.assuntos).toContain('Adultery -- Fiction');
    expect(f).toMatchObject({ direitos: 'Public domain in the USA.', data: '2017-10-15' });
    expect(f?.origem).toContain('gutenberg.org');
  });
});
