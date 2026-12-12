import type { EstadoObra, FiltroDeEstado, OrdemDaEstante } from '@bookworm/core';
import { arte } from './tema/arte';

// Os textos e a cor das capas da estante (v2, tela 6). A capa é desenho de objeto: não há
// arte de capa importada, então cada obra recebe um par da paleta do mockup, sempre o mesmo.

type NaCapa = { estado: EstadoObra; progresso: number };

export const CAPAS = arte.estante.capas;
export type CorDeCapa = { fundo: string; tinta: string };

const ESCOLHIVEIS = arte.estante.capasEscolhiveis;
/** O nome guardado no banco; a cor em si fica no tema. */
export type NomeDeCorDeCapa = keyof typeof ESCOLHIVEIS;

const ROTULO_DA_COR: Record<NomeDeCorDeCapa, string> = {
  verde: 'Verde-tinta',
  petroleo: 'Petróleo',
  ceu: 'Azul-céu',
  ameixa: 'Ameixa',
  vinho: 'Vinho',
  ferrugem: 'Ferrugem',
  mostarda: 'Mostarda',
  ambar: 'Âmbar',
  areia: 'Areia',
  marfim: 'Marfim',
  cafe: 'Café',
  grafite: 'Grafite',
};

/** As cores que a leitora pode escolher, na ordem em que aparecem no menu. */
export const CORES_DE_CAPA = (Object.keys(ESCOLHIVEIS) as NomeDeCorDeCapa[]).map((nome) => ({
  nome,
  rotulo: ROTULO_DA_COR[nome],
  cor: ESCOLHIVEIS[nome] as CorDeCapa,
}));

const pct = (progresso: number) => Math.round(progresso * 100);

const MARCA: Record<EstadoObra, string> = {
  lendo: 'lendo',
  em_pausa: 'pausa',
  quero_ler: 'quero ler',
  concluido: 'lido',
  abandonado: 'abandonado',
};

const ESTADO_FALADO: Record<EstadoObra, string> = {
  lendo: 'Lendo',
  em_pausa: 'Em pausa',
  quero_ler: 'Quero ler',
  concluido: 'Lido',
  abandonado: 'Abandonado',
};

const comPercentual = (estado: EstadoObra) => estado === 'lendo' || estado === 'em_pausa';

/** A marca no pé da capa: o estado e, para quem já começou, quanto foi lido. */
export function marcaDaCapa({ estado, progresso }: NaCapa): string {
  return comPercentual(estado) ? `${MARCA[estado]} · ${pct(progresso)}%` : MARCA[estado];
}

/**
 * A cor que a leitora escolheu; sem escolha, uma sorteada pelo id (FNV-1a), para a mesma obra
 * cair sempre no mesmo par de cores.
 */
export function corDaCapa({
  id,
  corCapa,
}: {
  id: string;
  corCapa: NomeDeCorDeCapa | null;
}): CorDeCapa {
  const escolhida = corCapa && ESCOLHIVEIS[corCapa];
  if (escolhida) return escolhida;
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return CAPAS[h % CAPAS.length] as CorDeCapa;
}

export function rodapeDaEstante(n: number, naParedePropria = false): string {
  const onde = naParedePropria ? 'nesta parede' : 'na estante';
  if (n === 0) return `Nenhum livro ${onde}`;
  return `${n} ${n === 1 ? 'livro' : 'livros'} ${onde}`;
}

/** O que o leitor de tela anuncia numa capa (RN-DS.12). */
export function rotuloDaCapa(obra: NaCapa & { titulo: string; autor: string | null }): string {
  const quem = obra.autor ? `, de ${obra.autor}` : '';
  const estado = comPercentual(obra.estado)
    ? `${ESTADO_FALADO[obra.estado]}, ${pct(obra.progresso)}% lido`
    : ESTADO_FALADO[obra.estado];
  return `${obra.titulo.replace(/\s+/g, ' ').trim()}${quem}. ${estado}. Abrir no leitor`;
}

/** As fichas de estado do fichário, na ordem em que aparecem. */
export const ROTULO_DO_ESTADO: Record<FiltroDeEstado, string> = {
  todos: 'Todos',
  lendo: 'Lendo',
  quero_ler: 'Quero ler',
  concluido: 'Lidos',
  em_pausa: 'Em pausa',
};

export const ROTULO_DA_ORDEM: Record<OrdemDaEstante, string> = {
  az: 'A–Z',
  recentes: 'Recentes',
  autor: 'Autor',
};

/** O que a ficha da frente do fichário mostra: a parede, o estado e a ordem escolhidos. */
export function fichaDaFrente({
  estado,
  ordem,
  parede,
}: {
  estado: FiltroDeEstado;
  ordem: OrdemDaEstante;
  parede: string | null;
}): string {
  const partes = parede
    ? [parede, ...(estado === 'todos' ? [] : [ROTULO_DO_ESTADO[estado]])]
    : [ROTULO_DO_ESTADO[estado]];
  return [...partes, ROTULO_DA_ORDEM[ordem]].join(' · ');
}

export type EscolhaDeCapa = 'arquivo' | 'gerada';

/**
 * A capa a mostrar: a imagem do arquivo, quando a leitora a escolheu e ela existe; senão null, e
 * quem desenha a capa usa a do app (cor, título e autor).
 */
export function capaParaMostrar(o: {
  capa: string | null;
  capaEscolhida: EscolhaDeCapa;
}): string | null {
  return o.capaEscolhida === 'arquivo' && o.capa ? o.capa : null;
}

/**
 * A troca de capa que o menu da estante oferece: sempre a outra, a que não está à mostra. Null
 * quando o arquivo não trouxe capa, porque aí só existe a desenhada pelo app.
 */
export function trocaDeCapa(o: {
  capa: string | null;
  capaEscolhida: EscolhaDeCapa;
}): { para: EscolhaDeCapa; rotulo: string } | null {
  if (!o.capa) return null;
  return capaParaMostrar(o)
    ? { para: 'gerada', rotulo: 'Usar a capa do BookWorm' }
    : { para: 'arquivo', rotulo: 'Usar a capa do arquivo' };
}

/** A cor só aparece na capa desenhada pelo app: com a do arquivo à mostra, não há o que pintar. */
export function podeMudarACor(o: { capa: string | null; capaEscolhida: EscolhaDeCapa }): boolean {
  return capaParaMostrar(o) === null;
}
