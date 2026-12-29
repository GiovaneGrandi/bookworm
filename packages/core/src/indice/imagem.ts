export type ExtensaoImagem = 'jpg' | 'png' | 'webp';

const comeca = (bytes: Uint8Array, assinatura: readonly number[], desde = 0) =>
  assinatura.every((b, i) => bytes[desde + i] === b);

/** Reconhece, pelos bytes, a imagem que a leitora quer de capa; null se o app não a aceita. */
export function detectarImagem(bytes: Uint8Array): ExtensaoImagem | null {
  if (comeca(bytes, [0xff, 0xd8, 0xff])) return 'jpg';
  if (comeca(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  // RIFF, quatro bytes de tamanho, WEBP
  if (comeca(bytes, [0x52, 0x49, 0x46, 0x46]) && comeca(bytes, [0x57, 0x45, 0x42, 0x50], 8)) {
    return 'webp';
  }
  return null;
}
