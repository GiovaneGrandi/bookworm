import { type EstadoObra, type FichaDoArquivo, type Formato, totalDePaginas } from '@bookworm/core';
import { formatarTamanho } from './formatar';

// Os textos da ficha do livro (Info). Regra da tela: o que o arquivo não traz some, nunca vira
// um campo vazio, e a data do arquivo nunca passa por data da obra.

export type AbaDaFicha = 'ficha' | 'leituras' | 'grifos' | 'impressoes';
export const ABAS_DA_FICHA: readonly { id: AbaDaFicha; rotulo: string }[] = [
  { id: 'ficha', rotulo: 'Ficha' },
  { id: 'leituras', rotulo: 'Leituras' },
  { id: 'grifos', rotulo: 'Grifos' },
  { id: 'impressoes', rotulo: 'Impressões' },
];

const MESES = 'jan fev mar abr mai jun jul ago set out nov dez'.split(' ');

/** "21 nov 2026", no fuso do aparelho. */
export function dataCurta(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
}

/** A data como o arquivo escreve: "2017-10-15", "2024-03", "2024"; o resto fica como veio. */
export function dataDoArquivo(iso: string): string {
  const m = iso.match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?(?:T|$)/);
  if (!m) return iso;
  const mes = m[2] && MESES[Number(m[2]) - 1];
  return [mes && m[3] ? Number(m[3]) : null, mes, m[1]].filter(Boolean).join(' ');
}

const IDIOMAS: Record<string, string> = {
  pt: 'português',
  en: 'inglês',
  es: 'espanhol',
  fr: 'francês',
  it: 'italiano',
  de: 'alemão',
};

type ObraNaFicha = {
  formato: Formato;
  idioma: string | null;
  totalCaracteres: number | null;
  tamanho: number;
  nomeArquivo: string;
};

/** Páginas canônicas (RN-02.12) e o idioma. O PDF não tem índice, então fala do arquivo. */
export function extensaoDaObra(o: ObraNaFicha): string {
  if (!o.totalCaracteres) return `${o.formato.toUpperCase()}, ${formatarTamanho(o.tamanho)}`;
  const n = totalDePaginas(o.totalCaracteres);
  const idioma = IDIOMAS[(o.idioma ?? '').slice(0, 2).toLowerCase()];
  return `${n} ${n === 1 ? 'página' : 'páginas'}${idioma ? `, em ${idioma}` : ''}`;
}

const DIREITOS: Record<string, string> = {
  'public domain in the usa.': 'Domínio público nos Estados Unidos',
};

const deOnde = (origem: string) => {
  const dominio = origem.match(/^https?:\/\/(?:www\.)?([^/]+)/)?.[1];
  if (!dominio) return { valor: origem };
  return dominio === 'gutenberg.org'
    ? { valor: 'Project Gutenberg', nota: dominio }
    : { valor: dominio };
};

export type DadoDoArquivo = { rotulo: string; valor: string; nota?: string };

/** O verso da ficha, na ordem em que se lê. Só o que veio. */
export function dadosDoArquivo(f: FichaDoArquivo | null, o: ObraNaFicha): DadoDoArquivo[] {
  const dados: (DadoDoArquivo | null)[] = [
    f?.serie
      ? {
          rotulo: 'Série',
          valor: f.serie.volume ? `${f.serie.nome}, volume ${f.serie.volume}` : f.serie.nome,
        }
      : null,
    f?.traducao ? { rotulo: 'Tradução', valor: f.traducao } : null,
    f?.ilustracao ? { rotulo: 'Ilustração', valor: f.ilustracao } : null,
    f?.editora ? { rotulo: 'Editora', valor: f.editora } : null,
    f?.isbn ? { rotulo: 'ISBN', valor: f.isbn } : null,
    f?.direitos
      ? { rotulo: 'Direitos', valor: DIREITOS[f.direitos.toLowerCase()] ?? f.direitos }
      : null,
    f?.origem ? { rotulo: 'Origem', ...deOnde(f.origem) } : null,
    f?.data
      ? {
          rotulo: 'Data no arquivo',
          valor: dataDoArquivo(f.data),
          nota: 'é desta edição digital, não da obra',
        }
      : null,
    { rotulo: 'Arquivo', valor: o.nomeArquivo, nota: formatarTamanho(o.tamanho) },
  ];
  return dados.filter((d) => d !== null);
}

/** Como a biblioteca americana escreve ("Adultery -- Fiction"), com vírgula no lugar do traço. */
export const assuntoLegivel = (assunto: string) => assunto.replace(/\s*--\s*/g, ', ');

export function botaoDeLer(estado: EstadoObra, progresso: number, pagina: number | null): string {
  if (estado === 'concluido') return 'Abrir de novo';
  if (progresso <= 0) return 'Começar a ler';
  const verbo = estado === 'em_pausa' ? 'Retomar' : 'Continuar';
  return pagina ? `${verbo} na página ${pagina}` : `${verbo} a leitura`;
}

/** Os textos da carta: antes de abrir o livro, durante a leitura e depois do fim. */
export function textosDaCarta(estado: EstadoObra, progresso: number) {
  if (estado === 'concluido') {
    return {
      kicker: 'Primeira impressão',
      titulo: 'A carta voltou',
      convite: 'o que você achou logo de cara?',
    };
  }
  return progresso > 0
    ? {
        kicker: 'Primeira impressão',
        titulo: 'Uma carta para o fim',
        convite: 'o que você achou logo de cara?',
      }
    : {
        kicker: 'Antes de abrir',
        titulo: 'O que você espera dele?',
        convite: 'uma aposta, uma dúvida, um motivo',
      };
}

export const FIOS_DA_RESENHA = [
  'O que eu contaria a alguém é',
  'Parei de ler quando',
  'Ainda não sei se',
] as const;

/** Puxar um fio começa uma linha nova, sem mexer no que já está escrito. */
export function puxarFio(rascunho: string, fio: string): string {
  return `${rascunho.trim() ? `${rascunho.trimEnd()}\n` : ''}${fio} `;
}

/** O pé da resenha passada a limpo: até onde a leitora tinha ido e quando. */
export function assinaturaDaResenha(em: number, pagina: number | null): string {
  return `${pagina ? `até a página ${pagina} · ` : ''}${dataCurta(em)}`;
}
