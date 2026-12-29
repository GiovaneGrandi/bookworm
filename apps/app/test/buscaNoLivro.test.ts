import { describe, expect, it } from 'vitest';
import { buscarNoLivroTodo, type FonteDaBusca } from '../src/buscaNoLivro';

const achado = (n: number) => ({ locator: { href: `c${n}`, type: 't' }, highlight: 'x' });

/** Um Readium de mentira: entrega uma página de resultados por arquivo do livro. */
function fonte(paginas: number[][]): FonteDaBusca & { pedidos: number } {
  let i = 0;
  const f = {
    pedidos: 0,
    async search() {
      i = 0;
      f.pedidos++;
      return {
        results: (paginas[0] ?? []).map(achado),
        hasMore: paginas.length > 1,
        isSupported: true,
      };
    },
    async loadMoreSearchResults() {
      i++;
      f.pedidos++;
      return {
        results: (paginas[i] ?? []).map(achado),
        hasMore: i < paginas.length - 1,
        isSupported: true,
      };
    },
  };
  return f;
}

describe('busca no livro todo', () => {
  it('não para no primeiro arquivo: vai até o fim do livro', async () => {
    const vistos: number[] = [];
    const f = fonte([[1], [2, 3], [], [4, 5]]);
    const fim = await buscarNoLivroTodo(
      f,
      'amada',
      {},
      (a) => vistos.push(a.length),
      () => false
    );
    expect(fim.achados.map((a) => a.locator.href)).toEqual(['c1', 'c2', 'c3', 'c4', 'c5']);
    expect(fim.completa).toBe(true);
    // Mostra o que já achou enquanto procura o resto.
    expect(vistos).toEqual([1, 3, 3, 5]);
  });

  it('uma busca nova interrompe a anterior', async () => {
    const f = fonte([[1], [2], [3]]);
    let pedidos = 0;
    const fim = await buscarNoLivroTodo(
      f,
      'amada',
      {},
      () => pedidos++,
      () => pedidos >= 1
    );
    expect(fim.completa).toBe(false);
    expect(f.pedidos).toBe(2);
  });

  it('livro sem busca (PDF) responde sem achados', async () => {
    const pdf: FonteDaBusca = {
      async search() {
        return { results: [], hasMore: false, isSupported: false };
      },
      async loadMoreSearchResults() {
        throw new Error('não chama');
      },
    };
    const fim = await buscarNoLivroTodo(
      pdf,
      'x',
      {},
      () => {},
      () => false
    );
    expect(fim).toEqual({ achados: [], completa: true, suportada: false });
  });
});
