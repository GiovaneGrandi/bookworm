/**
 * O estojo do leitor (12/12/2026): grifos, notas, dicionário e tradução a partir do trecho que a
 * leitora segura na página (RN-02.18 a RN-02.22).
 */

/** Os quatro marca-textos (RN-02.18), na ordem em que ficam no estojo. */
export const CORES_DE_GRIFO = ['ambar', 'oliva', 'tinta', 'carmim'] as const;
export type CorDeGrifo = (typeof CORES_DE_GRIFO)[number];

export const NOTA_MAX = 2000;

/** A nota como será guardada; null se não sobra nada. */
export function aparaNota(texto: string): string | null {
  return texto.trim().slice(0, NOTA_MAX) || null;
}

/** O trecho é uma palavra só? É o que decide se o dicionário aparece. */
export function umaPalavraSo(trecho: string): boolean {
  return /^[^\p{L}\s]*\p{L}[\p{L}\p{M}'’-]*[^\p{L}\s]*$/u.test(trecho.trim());
}

/** Os idiomas do tradutor do aparelho, pelo nome em português (o código é o BCP 47 dele). */
export const IDIOMAS_DE_TRADUCAO = (
  [
    ['af', 'africâner'],
    ['sq', 'albanês'],
    ['de', 'alemão'],
    ['ar', 'árabe'],
    ['be', 'bielorrusso'],
    ['bn', 'bengali'],
    ['bg', 'búlgaro'],
    ['kn', 'canarês'],
    ['ca', 'catalão'],
    ['zh', 'chinês'],
    ['ko', 'coreano'],
    ['ht', 'crioulo haitiano'],
    ['hr', 'croata'],
    ['da', 'dinamarquês'],
    ['sk', 'eslovaco'],
    ['sl', 'esloveno'],
    ['es', 'espanhol'],
    ['eo', 'esperanto'],
    ['et', 'estoniano'],
    ['fi', 'finlandês'],
    ['fr', 'francês'],
    ['gl', 'galego'],
    ['cy', 'galês'],
    ['ka', 'georgiano'],
    ['el', 'grego'],
    ['gu', 'guzerate'],
    ['he', 'hebraico'],
    ['hi', 'hindi'],
    ['nl', 'holandês'],
    ['hu', 'húngaro'],
    ['id', 'indonésio'],
    ['en', 'inglês'],
    ['ga', 'irlandês'],
    ['is', 'islandês'],
    ['it', 'italiano'],
    ['ja', 'japonês'],
    ['lv', 'letão'],
    ['lt', 'lituano'],
    ['mk', 'macedônio'],
    ['ms', 'malaio'],
    ['mt', 'maltês'],
    ['mr', 'marata'],
    ['no', 'norueguês'],
    ['fa', 'persa'],
    ['pl', 'polonês'],
    ['pt', 'português'],
    ['ro', 'romeno'],
    ['ru', 'russo'],
    ['sw', 'suaíli'],
    ['sv', 'sueco'],
    ['tl', 'tagalo'],
    ['th', 'tailandês'],
    ['ta', 'tâmil'],
    ['cs', 'tcheco'],
    ['te', 'telugo'],
    ['tr', 'turco'],
    ['uk', 'ucraniano'],
    ['ur', 'urdu'],
    ['vi', 'vietnamita'],
  ] as const
).map(([codigo, nome]) => ({ codigo: codigo as string, nome: nome as string }));

const conhecido = (codigo: unknown): codigo is string =>
  IDIOMAS_DE_TRADUCAO.some((i) => i.codigo === codigo);

export function nomeDoIdioma(codigo: string): string {
  return IDIOMAS_DE_TRADUCAO.find((i) => i.codigo === codigo)?.nome ?? codigo;
}

/** Alguns EPUBs declaram o idioma no código de três letras. */
const TRES_LETRAS: Record<string, string> = {
  por: 'pt',
  eng: 'en',
  spa: 'es',
  fra: 'fr',
  fre: 'fr',
  ita: 'it',
  deu: 'de',
  ger: 'de',
};

/** O idioma que o livro declara; sem declaração que sirva, português. */
export function idiomaDoLivro(declarado: string | readonly string[] | undefined): string {
  const todos = typeof declarado === 'string' ? [declarado] : (declarado ?? []);
  for (const d of todos) {
    const base = d.trim().toLowerCase().split(/[-_]/)[0] ?? '';
    const codigo = TRES_LETRAS[base] ?? base;
    if (conhecido(codigo)) return codigo;
  }
  return 'pt';
}

/** Para onde traduzir: o último escolhido, ou português (inglês, se o livro já é em português). */
export function destinoDaTraducao(origem: string, ultimo: string | null): string {
  if (ultimo && ultimo !== origem) return ultimo;
  return origem === 'pt' ? 'en' : 'pt';
}

/** Os idiomas que ainda não estão no aparelho. O tradutor já vem com o inglês. */
export function faltaBaixar(de: string, para: string, baixados: readonly string[]): string[] {
  return [de, para].filter((i) => i !== 'en' && !baixados.includes(i));
}

/** O que o estojo lembra entre um livro e outro. */
export type PreferenciasDoEstojo = { destino: string | null; viuGuia: boolean };

export function normalizarEstojo(bruto: unknown): PreferenciasDoEstojo {
  const b = (bruto ?? {}) as Record<string, unknown>;
  return { destino: conhecido(b.destino) ? b.destino : null, viuGuia: b.viuGuia === true };
}
