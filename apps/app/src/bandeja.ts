import type { Formato } from '@bookworm/core';

type Recebido =
  | { tipo: 'importada'; titulo: string; formato: Formato }
  | { tipo: 'ja_na_gaveta' | 'recusada' };

/**
 * O alto da folha de Importar. Com o aparelho aberto, a folha é do livro que chegou até a leitora
 * decidir o que fazer com ele; em repouso, e sempre no aparelho fechado, é o convite (RN-DV.13).
 */
export function cabecaDaBandeja(
  recebido: Recebido | null,
  metades: boolean
): { kicker: string; titulo: string } {
  if (metades && recebido?.tipo === 'importada') {
    return {
      kicker: `Chegou agora · ${recebido.formato === 'pdf' ? 'PDF' : 'EPUB'}`,
      titulo: recebido.titulo.replace(/\s+/g, ' ').trim(),
    };
  }
  return { kicker: 'Bandeja de entrada', titulo: 'Pôr um livro na mesa' };
}
