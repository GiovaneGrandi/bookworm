import { describe, expect, it } from 'vitest';
import { detectarImagem } from '../src/index';

const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

describe('Capa própria · a imagem se reconhece pelos bytes, não pelo nome', () => {
  it('JPG, PNG e WebP entram', () => {
    expect(detectarImagem(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1]))).toBe('jpg');
    expect(
      detectarImagem(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 9]))
    ).toBe('png');
    expect(
      detectarImagem(new Uint8Array([...ascii('RIFF'), 1, 2, 3, 4, ...ascii('WEBP'), 0]))
    ).toBe('webp');
  });

  it('o resto é recusado: PDF, um RIFF que não é WebP, vazio', () => {
    expect(detectarImagem(new Uint8Array(ascii('%PDF-1.7')))).toBeNull();
    expect(
      detectarImagem(new Uint8Array([...ascii('RIFF'), 1, 2, 3, 4, ...ascii('WAVE')]))
    ).toBeNull();
    expect(detectarImagem(new Uint8Array())).toBeNull();
  });
});
