import { type RefObject, useCallback, useRef, useState } from 'react';
import type { ReadiumViewRef, SearchOptions, SearchResult } from 'react-native-readium';

// A busca da ficha do livro (LEI-13). O Readium entrega os achados um arquivo do livro por vez;
// pedir o próximo só quando a lista chegava ao fim fazia a contagem mentir ("1 ocorrência" de
// cinco). Aqui a busca corre o livro inteiro de uma vez e mostra o que já achou enquanto anda.

type PaginaDaBusca = { results: SearchResult[]; hasMore: boolean; isSupported: boolean };

/** O pedaço do Readium que a busca usa. */
export type FonteDaBusca = {
  search(termo: string, opcoes?: SearchOptions): Promise<PaginaDaBusca>;
  loadMoreSearchResults(): Promise<PaginaDaBusca>;
};

export type FimDaBusca = { achados: SearchResult[]; completa: boolean; suportada: boolean };

/**
 * Pede ao Readium arquivo após arquivo até o fim do livro. `aoAchar` recebe a lista acumulada a
 * cada arquivo lido; `cancelada` interrompe, quando outra busca começou ou a ficha fechou.
 */
export async function buscarNoLivroTodo(
  fonte: FonteDaBusca,
  termo: string,
  opcoes: SearchOptions,
  aoAchar: (achados: SearchResult[]) => void,
  cancelada: () => boolean
): Promise<FimDaBusca> {
  let pagina = await fonte.search(termo, opcoes);
  let achados = pagina.results;
  if (!pagina.isSupported) return { achados: [], completa: true, suportada: false };
  while (!cancelada()) {
    aoAchar(achados);
    if (!pagina.hasMore) return { achados, completa: true, suportada: true };
    pagina = await fonte.loadMoreSearchResults();
    if (pagina.results.length > 0) achados = [...achados, ...pagina.results];
  }
  return { achados, completa: false, suportada: true };
}

export type BuscaNoLivro = {
  /** O último termo procurado, já sem espaços nas pontas. */
  termo: string;
  achados: SearchResult[];
  /** Enquanto ainda há arquivo do livro por ler. */
  buscando: boolean;
  procurar: (termo: string, opcoes?: SearchOptions) => void;
  limpar: () => void;
};

export function useBuscaNoLivro(ref: RefObject<ReadiumViewRef | null>): BuscaNoLivro {
  const [termo, setTermo] = useState('');
  const [achados, setAchados] = useState<SearchResult[]>([]);
  const [buscando, setBuscando] = useState(false);
  // Cada busca tem um número; a que não é mais a última para no próximo arquivo.
  const vez = useRef(0);

  const procurar = useCallback(
    (bruto: string, opcoes: SearchOptions = {}) => {
      const t = bruto.trim();
      const leitor = ref.current;
      setTermo(t);
      if (!leitor || !t) return;
      const minha = ++vez.current;
      const valendo = () => minha === vez.current;
      setAchados([]);
      setBuscando(true);
      buscarNoLivroTodo(
        leitor,
        t,
        opcoes,
        // Arquivo sem achado nenhum não redesenha o leitor: a lista é a mesma.
        (a) => valendo() && setAchados((atual) => (atual.length === a.length ? atual : a)),
        () => !valendo()
      )
        .catch(() => undefined)
        .finally(() => valendo() && setBuscando(false));
    },
    [ref]
  );

  const limpar = useCallback(() => {
    vez.current++;
    ref.current?.cancelSearch();
    setTermo('');
    setAchados([]);
    setBuscando(false);
  }, [ref]);

  return { termo, achados, buscando, procurar, limpar };
}
