import type {
  EscolhaDeCapa,
  EstadoObra,
  FiltroDeEstado,
  NomeDeCorDeCapa,
  OrdemDaEstante,
} from '@bookworm/core';
import { FAIXA_DA_DOBRA } from './janela';
import { arte } from './tema/arte';

// Os textos e a cor das capas da estante (v2, tela 6). A capa é desenho de objeto: não há
// arte de capa importada, então cada obra recebe um par da paleta do mockup, sempre o mesmo.

type NaCapa = { estado: EstadoObra; progresso: number };

export const CAPAS = arte.estante.capas;
export type CorDeCapa = { fundo: string; tinta: string };

const ESCOLHIVEIS = arte.estante.capasEscolhiveis;

export type { EscolhaDeCapa, NomeDeCorDeCapa };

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

/** Ao lado da busca, na estante alta: quantos livros há, quando nada esconde parte deles. */
export function topoDaEstante(n: number, inteira: boolean): string | null {
  if (!inteira || n === 0) return null;
  return `toda a estante · ${n} ${n === 1 ? 'livro' : 'livros'}`;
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

type CapasDaObra = {
  capa: string | null;
  capaPropria: string | null;
  capaEscolhida: EscolhaDeCapa;
};

/**
 * A imagem de capa a mostrar: a do arquivo ou a que a leitora subiu, quando escolhida e existente;
 * senão null, e quem desenha a capa usa a do app (cor, título e autor).
 */
export function capaParaMostrar(o: CapasDaObra): string | null {
  if (o.capaEscolhida === 'arquivo') return o.capa;
  if (o.capaEscolhida === 'propria') return o.capaPropria;
  return null;
}

/** As outras capas que o livro já tem: as que existem e não estão à mostra. */
export function outrasCapas(o: CapasDaObra): { para: EscolhaDeCapa; rotulo: string }[] {
  const aMostra = capaParaMostrar(o) ? o.capaEscolhida : 'gerada';
  const todas: { para: EscolhaDeCapa; rotulo: string; existe: boolean }[] = [
    { para: 'arquivo', rotulo: 'Usar a capa do arquivo', existe: o.capa !== null },
    { para: 'gerada', rotulo: 'Usar a capa do BookWorm', existe: true },
    { para: 'propria', rotulo: 'Usar a sua imagem', existe: o.capaPropria !== null },
  ];
  return todas
    .filter((c) => c.existe && c.para !== aMostra)
    .map(({ para, rotulo }) => ({ para, rotulo }));
}

/** A cor só aparece na capa desenhada pelo app: com uma imagem à mostra, não há o que pintar. */
export function podeMudarACor(o: CapasDaObra): boolean {
  return capaParaMostrar(o) === null;
}

/**
 * No Flip, nenhuma capa cruza a dobra com a estante em repouso (RN-DV.22): a primeira fileira que
 * cairia nela desce até ficar abaixo. `dobra` é a altura dela a partir do alto das prateleiras.
 */
export function respiroDaDobra({
  fileiras,
  altura,
  vao,
  dobra,
}: {
  fileiras: number;
  altura: number;
  vao: number;
  dobra: number;
}): { fileira: number; respiro: number } | null {
  if (altura <= 0) return null;
  for (let fileira = 0; fileira < fileiras; fileira++) {
    const alto = fileira * (altura + vao);
    const abaixo = dobra + FAIXA_DA_DOBRA / 2;
    if (alto < abaixo && alto + altura > dobra - FAIXA_DA_DOBRA / 2) {
      return { fileira, respiro: abaixo - alto };
    }
  }
  return null;
}
