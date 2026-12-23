import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { extrairCapaEpub } from '../src/index';
import { criarEpub } from './fixtures/epub';

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 9]);
const capitulo = { id: 'c1', href: 'cap1.xhtml', corpo: '<p>Texto.</p>' };

describe('Capa do EPUB · a imagem que o próprio arquivo declara', () => {
  it('EPUB 3: o item do manifesto com a propriedade cover-image', () => {
    const epub = criarEpub({
      recursos: [capitulo],
      imagens: [
        { id: 'outra', href: 'img/mapa.png', mediaType: 'image/png', bytes: PNG },
        {
          id: 'capa',
          href: 'img/frente.jpg',
          mediaType: 'image/jpeg',
          properties: 'cover-image',
          bytes: JPEG,
        },
      ],
    });
    expect(extrairCapaEpub(epub)).toEqual({ bytes: JPEG, extensao: 'jpg' });
  });

  it('EPUB 2: o <meta name="cover"> aponta o id do item', () => {
    const epub = criarEpub({
      recursos: [capitulo],
      metaCover: 'img-capa',
      imagens: [{ id: 'img-capa', href: 'frente.png', mediaType: 'image/png', bytes: PNG }],
    });
    expect(extrairCapaEpub(epub)).toEqual({ bytes: PNG, extensao: 'png' });
  });

  it('sem declaração, vale uma imagem com "cover" ou "capa" no nome', () => {
    const epub = criarEpub({
      recursos: [capitulo],
      imagens: [
        { id: 'i1', href: 'img/mapa.png', mediaType: 'image/png', bytes: PNG },
        { id: 'i2', href: 'img/cover.jpg', mediaType: 'image/jpeg', bytes: JPEG },
      ],
    });
    expect(extrairCapaEpub(epub)?.extensao).toBe('jpg');
  });

  it('sem capa nenhuma, devolve null', () => {
    const epub = criarEpub({
      recursos: [capitulo],
      imagens: [{ id: 'i1', href: 'img/mapa.png', mediaType: 'image/png', bytes: PNG }],
    });
    expect(extrairCapaEpub(epub)).toBeNull();
  });

  it('declarada mas ausente do zip, ou de tipo que não é imagem, devolve null', () => {
    const semArquivo = criarEpub({ recursos: [capitulo], metaCover: 'nao-existe' });
    expect(extrairCapaEpub(semArquivo)).toBeNull();
    const svg = criarEpub({
      recursos: [capitulo],
      imagens: [
        {
          id: 'c',
          href: 'c.svg',
          mediaType: 'image/svg+xml',
          properties: 'cover-image',
          bytes: new Uint8Array([60]),
        },
      ],
    });
    expect(extrairCapaEpub(svg)).toBeNull();
  });

  it('arquivo que nem é zip devolve null, sem lançar', () => {
    expect(extrairCapaEpub(new Uint8Array([1, 2, 3]))).toBeNull();
  });

  it('o Dom Casmurro do Gutenberg traz a capa em JPEG', () => {
    const arquivo = join(__dirname, '../../../apps/app/assets/acervo/dom-casmurro.epub');
    const capa = extrairCapaEpub(new Uint8Array(readFileSync(arquivo)));
    expect(capa?.extensao).toBe('jpg');
    expect(capa?.bytes.byteLength).toBeGreaterThan(10_000);
  });
});
