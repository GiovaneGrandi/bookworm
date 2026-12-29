/**
 * Modo estudo (RN-02.29–RN-02.38): o original com a tradução de cada frase numa tira de papel
 * vegetal logo abaixo — o tutor. Aqui mora só a regra: o que vale por obra, que par de idiomas
 * se traduz e quais frases ainda faltam. A tradução em si é do aparelho (RN-02.36).
 */

/** Os idiomas da primeira versão: inglês ↔ português, nos dois sentidos (RN-02.31). */
export const IDIOMAS_DO_ESTUDO = ['en', 'pt'] as const;

/** De quanto em quanto texto vem uma tira: nunca por linha, que muda com a letra e a margem. */
export type FrequenciaDoTutor = 'frase' | 'duasFrases' | 'tresFrases' | 'paragrafo';

/** O tutor à vista, ou cada tira fechada até o toque (RN-02.34). */
export type Tutor = 'visivel' | 'dobrado';

export type EstudoDaObra = {
  ligado: boolean;
  tutor: Tutor;
  /** O idioma do livro corrigido à mão; null segue o que o EPUB declara. */
  origem: string | null;
  frequencia: FrequenciaDoTutor;
};

/** Os ajustes do modo estudo, por obra: ligar numa não muda as outras. */
export type EstudosPorObra = Readonly<Record<string, EstudoDaObra>>;

export const ESTUDO_PADRAO: EstudoDaObra = {
  ligado: false,
  tutor: 'visivel',
  origem: null,
  frequencia: 'frase',
};

const FREQUENCIAS: readonly FrequenciaDoTutor[] = [
  'frase',
  'duasFrases',
  'tresFrases',
  'paragrafo',
];

const doEstudo = (idioma: unknown): idioma is string =>
  typeof idioma === 'string' && (IDIOMAS_DO_ESTUDO as readonly string[]).includes(idioma);

function normalizarUm(dados: unknown): EstudoDaObra {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return ESTUDO_PADRAO;
  const d = dados as Record<string, unknown>;
  return {
    ligado: d.ligado === true,
    tutor: d.tutor === 'dobrado' ? 'dobrado' : 'visivel',
    origem: doEstudo(d.origem) ? d.origem : null,
    frequencia: FREQUENCIAS.includes(d.frequencia as FrequenciaDoTutor)
      ? (d.frequencia as FrequenciaDoTutor)
      : 'frase',
  };
}

/** O que vem do banco, saneado: cada campo inválido volta ao padrão. */
export function normalizarEstudos(dados: unknown): EstudosPorObra {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return {};
  const saida: Record<string, EstudoDaObra> = {};
  for (const [obra, valor] of Object.entries(dados)) saida[obra] = normalizarUm(valor);
  return saida;
}

export function estudoDaObra(estudos: EstudosPorObra, obra: string): EstudoDaObra {
  return estudos[obra] ?? ESTUDO_PADRAO;
}

export function mudarEstudo(
  estudos: EstudosPorObra,
  obra: string,
  mudanca: Partial<EstudoDaObra>
): EstudosPorObra {
  return { ...estudos, [obra]: { ...estudoDaObra(estudos, obra), ...mudanca } };
}

export type MotivoSemEstudo = 'pdf' | 'mesmoIdioma' | 'parNaoSuportado';

export type ParDoEstudo =
  | { disponivel: true; de: string; para: string }
  | { disponivel: false; motivo: MotivoSemEstudo };

/**
 * De que idioma para qual se traduz: do idioma do livro (o corrigido vale mais que o declarado)
 * para o do app (RN-02.31). Só EPUB (RN-02.30).
 */
export function parDoEstudo({
  formato,
  idiomaDoLivro,
  origemCorrigida,
  idiomaDoApp = 'pt',
}: {
  formato: 'epub' | 'pdf';
  idiomaDoLivro: string;
  origemCorrigida: string | null;
  idiomaDoApp?: string;
}): ParDoEstudo {
  if (formato === 'pdf') return { disponivel: false, motivo: 'pdf' };
  const de = origemCorrigida ?? idiomaDoLivro;
  if (de === idiomaDoApp) return { disponivel: false, motivo: 'mesmoIdioma' };
  if (!doEstudo(de) || !doEstudo(idiomaDoApp)) {
    return { disponivel: false, motivo: 'parNaoSuportado' };
  }
  return { disponivel: true, de, para: idiomaDoApp };
}

/** "Corrigir" passa para o outro idioma do estudo. */
export function outraOrigem(atual: string): string {
  const i = (IDIOMAS_DO_ESTUDO as readonly string[]).indexOf(atual);
  return IDIOMAS_DO_ESTUDO[(i + 1) % IDIOMAS_DO_ESTUDO.length] ?? 'en';
}

/** O motivo escrito na própria chave, quando ela fica desabilitada (RN-02.30). */
export function explicarSemEstudo(motivo: MotivoSemEstudo): string {
  switch (motivo) {
    case 'pdf':
      return 'Em PDF não há modo estudo: a fotocópia não abre espaço entre as linhas.';
    case 'mesmoIdioma':
      return 'O livro já está no idioma do app. Se ele for de outro idioma, corrija abaixo.';
    case 'parNaoSuportado':
      return 'Por enquanto o modo estudo traduz só entre inglês e português.';
  }
}

const TEM_LETRA = /\p{L}/u;

/** As frases que ainda vão ao tradutor: novas, sem repetição e com alguma letra. */
export function aTraduzir(
  frases: readonly string[],
  feitas: ReadonlyMap<string, string>
): string[] {
  const vistas = new Set<string>();
  const saida: string[] = [];
  for (const crua of frases) {
    const frase = crua.trim();
    if (!TEM_LETRA.test(frase) || feitas.has(frase) || vistas.has(frase)) continue;
    vistas.add(frase);
    saida.push(frase);
  }
  return saida;
}

/** Quantas frases cada tira cobre; 0 é o parágrafo inteiro. */
export function passoDoTutor(frequencia: FrequenciaDoTutor): number {
  return { frase: 1, duasFrases: 2, tresFrases: 3, paragrafo: 0 }[frequencia];
}

/**
 * Depois de quais frases de um parágrafo (índices) vem uma tira. A tira nunca atravessa o
 * parágrafo: a sobra do fim dele ganha a sua. Espelhado no trecho que roda na página (tutor.ts).
 */
export function cortesDoTutor(frases: number, passo: number): number[] {
  const cortes: number[] = [];
  for (let i = 0; i < frases; i++) {
    const ultima = i === frases - 1;
    if (ultima || (passo > 0 && (i + 1) % passo === 0)) cortes.push(i);
  }
  return cortes;
}
