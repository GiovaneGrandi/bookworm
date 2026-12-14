import { strFromU8, unzipSync } from 'fflate';
import { Parser } from 'htmlparser2';

// Índice de caracteres de uma obra EPUB (RN-02.10, RN-03.2, RN-ST.8, stack.md §6).
// Função pura: recebe os bytes do arquivo e devolve um dado serializável, gerado uma vez na
// importação e persistido. A posição de leitura sai daqui sem reler o arquivo.

export type RecursoIndice = {
  /** Caminho do recurso a partir da raiz do zip, decodificado e sem fragmento. */
  href: string;
  /** Offset cumulativo, em caracteres do conteúdo principal, onde o recurso começa. */
  inicio: number;
  /** Caracteres com espaços (RN-03.2) que o recurso contribui. Zero se excluído. */
  caracteres: number;
  /** Se o recurso conta como conteúdo principal (RN-02.10). */
  incluido: boolean;
};

export type MetadadosEpub = {
  titulo: string | null;
  autor: string | null;
  idioma: string | null;
};

export type IndiceEpub = {
  metadados: MetadadosEpub;
  recursos: RecursoIndice[];
  total: number;
  /** Começo do texto contado, para conferência (ex.: a licença do Gutenberg não entra). */
  amostraInicial: string;
};

export type MotivoErroEpub = 'nao_e_zip' | 'sem_container' | 'sem_opf' | 'sem_espinha' | 'drm';

export class ErroEpub extends Error {
  constructor(
    readonly motivo: MotivoErroEpub,
    detalhe?: string
  ) {
    super(detalhe ? `${motivo}: ${detalhe}` : motivo);
    this.name = 'ErroEpub';
  }
}

// O que não é conteúdo principal (RN-02.10): capa, ficha catalográfica, sumário e créditos.
// Vocabulário do EPUB 3 (epub:type), do EPUB 2 (<guide>) e do DPUB-ARIA (role="doc-*").
const TIPOS_EXCLUIDOS = new Set([
  'cover',
  'toc',
  'copyright-page',
  'colophon',
  'credits',
  'imprint',
  'landmarks',
]);
const PAPEIS_EXCLUIDOS = new Set(['doc-cover', 'doc-toc', 'doc-colophon', 'doc-credits']);
// O Project Gutenberg marca a licença e a ficha técnica que abrem e fecham toda obra.
const CLASSES_EXCLUIDAS = new Set(['pg-boilerplate']);
const SEM_TEXTO = new Set(['script', 'style', 'head', 'title']);
const BLOCOS = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'br',
  'dd',
  'div',
  'dl',
  'dt',
  'figcaption',
  'figure',
  'footer',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hr',
  'li',
  'main',
  'nav',
  'ol',
  'p',
  'pre',
  'section',
  'table',
  'td',
  'th',
  'tr',
  'ul',
]);
// Ofuscação de fonte não é DRM: o texto continua legível.
const OFUSCACAO_DE_FONTE = new Set([
  'http://www.idpf.org/2008/embedding',
  'http://ns.adobe.com/pdf/enc#RC',
]);

type Elemento = { nome: string; attrs: Record<string, string>; texto: string };

/** Lista plana de elementos de um XML, com o texto direto de cada um. */
function elementosXml(xml: string): Elemento[] {
  const todos: Elemento[] = [];
  const pilha: Elemento[] = [];
  const parser = new Parser(
    {
      onopentag(nome, attrs) {
        const el = { nome: localDe(nome), attrs, texto: '' };
        todos.push(el);
        pilha.push(el);
      },
      ontext(texto) {
        const topo = pilha[pilha.length - 1];
        if (topo) topo.texto += texto;
      },
      onclosetag() {
        pilha.pop();
      },
    },
    { xmlMode: true, decodeEntities: true }
  );
  parser.write(xml);
  parser.end();
  return todos;
}

function localDe(nome: string): string {
  const i = nome.indexOf(':');
  return (i >= 0 ? nome.slice(i + 1) : nome).toLowerCase();
}

function tokens(valor: string | undefined): string[] {
  return valor ? valor.split(/\s+/).filter(Boolean) : [];
}

function diretorioDe(caminho: string): string {
  const i = caminho.lastIndexOf('/');
  return i >= 0 ? caminho.slice(0, i + 1) : '';
}

/** Resolve um href relativo a um diretório, sem fragmento, normalizado e decodificado. */
function resolver(base: string, href: string): string {
  const semFragmento = href.split('#')[0] ?? '';
  const partes: string[] = [];
  for (const parte of `${base}${semFragmento}`.split('/')) {
    if (parte === '..') partes.pop();
    else if (parte !== '.' && parte !== '') partes.push(parte);
  }
  const caminho = partes.join('/');
  try {
    return decodeURIComponent(caminho);
  } catch {
    return caminho;
  }
}

/** O id de uma âncora (`#cap%C3%ADtulo2`) como está no XHTML; malformado, fica como veio. */
export function idDaAncora(id: string): string {
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}

/** Uma âncora dentro de um arquivo (`livro.xhtml#cap2`): o arquivo normalizado e o id decodificado. */
export function ancoraDoHref(href: string): { arquivo: string; id: string } | null {
  const [arquivo, id] = href.split('#');
  if (!arquivo || !id) return null;
  return { arquivo: normalizarHref(arquivo), id: idDaAncora(id) };
}

/** A chave com que `ancorasDoEpub` guarda a medida de uma âncora e o sumário a procura. */
export function chaveDaAncora(a: { arquivo: string; id: string }): string {
  return `${a.arquivo}#${a.id}`;
}

/** Normaliza um href como vem num locator do leitor: sem barra inicial e sem fragmento. */
export function normalizarHref(href: string): string {
  return resolver('', href);
}

function descompactar(bytes: Uint8Array, quer: (nome: string) => boolean) {
  try {
    return unzipSync(bytes, { filter: (f) => quer(f.name) });
  } catch (e) {
    throw new ErroEpub('nao_e_zip', String(e));
  }
}

function lerTexto(arquivos: Record<string, Uint8Array>, caminho: string): string | undefined {
  const bytes = arquivos[caminho];
  return bytes ? strFromU8(bytes) : undefined;
}

function verificarDrm(xml: string | undefined, temRights: boolean) {
  if (temRights) throw new ErroEpub('drm', 'META-INF/rights.xml');
  if (!xml) return;
  let algoritmo = '';
  for (const el of elementosXml(xml)) {
    if (el.nome === 'encrypteddata') algoritmo = '';
    if (el.nome === 'encryptionmethod') algoritmo = el.attrs.Algorithm ?? el.attrs.algorithm ?? '';
    if (el.nome === 'cipherreference' && !OFUSCACAO_DE_FONTE.has(algoritmo)) {
      throw new ErroEpub('drm', el.attrs.URI ?? el.attrs.uri);
    }
  }
}

/** Texto do corpo de um XHTML, sem o que não é conteúdo principal, e se o body inteiro caiu. */
function textoDoCorpo(xhtml: string): string {
  return lerCorpo(xhtml).texto;
}

/**
 * O texto do corpo e, para cada `id` pedido, quantos caracteres desse texto vêm antes do
 * elemento: a mesma conta do índice, para a âncora cair onde o índice a poria.
 */
function lerCorpo(
  xhtml: string,
  ids: ReadonlySet<string> = new Set()
): { texto: string; marcas: Map<string, number> } {
  let texto = '';
  let dentroDoBody = false;
  const brutas = new Map<string, number>();
  // Pilha paralela às tags abertas: true se a tag (ou um ancestral) é excluída.
  const excluida: boolean[] = [];

  const parser = new Parser(
    {
      onopentag(nome, attrs) {
        const pai = excluida[excluida.length - 1] ?? false;
        if (nome === 'body') dentroDoBody = true;
        const fora =
          pai ||
          SEM_TEXTO.has(nome) ||
          tokens(attrs['epub:type']).some((t) => TIPOS_EXCLUIDOS.has(t)) ||
          tokens(attrs.role).some((t) => PAPEIS_EXCLUIDOS.has(t)) ||
          tokens(attrs.class).some((t) => CLASSES_EXCLUIDAS.has(t));
        excluida.push(fora);
        if (BLOCOS.has(nome)) texto += ' ';
        if (attrs.id && ids.has(attrs.id) && !brutas.has(attrs.id))
          brutas.set(attrs.id, texto.length);
      },
      ontext(trecho) {
        if (dentroDoBody && !excluida[excluida.length - 1]) texto += trecho;
      },
      onclosetag(nome) {
        excluida.pop();
        if (BLOCOS.has(nome)) texto += ' ';
        if (nome === 'body') dentroDoBody = false;
      },
    },
    { decodeEntities: true, recognizeSelfClosing: true, lowerCaseTags: true }
  );
  parser.write(xhtml);
  parser.end();
  const final = texto.replace(/\s+/g, ' ').trim();
  const total = contar(final);
  const marcas = new Map<string, number>();
  for (const [id, antes] of contarAte(texto, brutas)) marcas.set(id, Math.min(antes, total));
  return { texto: final, marcas };
}

const ESPACO = /\s/;

/**
 * Para cada marca (um índice no texto bruto), os caracteres antes dela no texto normalizado:
 * o mesmo que `contar(texto.slice(0, i).replace(/\s+/g, ' ').trimStart())`, numa passada só.
 * Num livro de um arquivo com centenas de capítulos, a conta por marca era quadrática.
 */
function contarAte(texto: string, brutas: ReadonlyMap<string, number>): Map<string, number> {
  const resultado = new Map<string, number>();
  const fila = [...brutas].sort((a, b) => a[1] - b[1]);
  let proxima = 0;
  let n = 0;
  let comecou = false; // já passou do espaço inicial (trimStart)
  let noEspaco = false; // a corrida de espaços corrente já contou o seu um
  let i = 0;
  for (;;) {
    let marca = fila[proxima];
    while (marca && marca[1] <= i) {
      resultado.set(marca[0], n);
      marca = fila[++proxima];
    }
    if (!marca || i >= texto.length) break;
    const codigo = texto.codePointAt(i) ?? 0;
    const largura = codigo > 0xffff ? 2 : 1;
    if (ESPACO.test(texto.charAt(i))) {
      if (comecou && !noEspaco) {
        n++;
        noEspaco = true;
      }
    } else {
      n++;
      comecou = true;
      noEspaco = false;
    }
    i += largura;
  }
  // Marcas além do fim do texto ficam no total.
  for (const [id] of fila.slice(proxima)) resultado.set(id, n);
  return resultado;
}

/** Caracteres com espaços (RN-03.2), contando pontos de código, não unidades UTF-16. */
function contar(texto: string): number {
  let n = 0;
  for (const _ of texto) n++;
  return n;
}

export function montarIndiceEpub(bytes: Uint8Array): IndiceEpub {
  // 1ª passada: só o que diz onde está o resto.
  const nomes: string[] = [];
  const meta = descompactar(bytes, (nome) => {
    nomes.push(nome);
    return nome === 'META-INF/container.xml' || nome === 'META-INF/encryption.xml';
  });
  verificarDrm(lerTexto(meta, 'META-INF/encryption.xml'), nomes.includes('META-INF/rights.xml'));

  const container = lerTexto(meta, 'META-INF/container.xml');
  if (!container) throw new ErroEpub('sem_container');
  const rootfile = elementosXml(container).find((e) => e.nome === 'rootfile');
  const caminhoOpf = rootfile?.attrs['full-path'];
  if (!caminhoOpf) throw new ErroEpub('sem_opf');

  const opfBytes = descompactar(bytes, (nome) => nome === caminhoOpf);
  const opf = lerTexto(opfBytes, caminhoOpf);
  if (!opf) throw new ErroEpub('sem_opf', caminhoOpf);
  const dirOpf = diretorioDe(caminhoOpf);
  const elementos = elementosXml(opf);

  const primeiro = (nome: string) => elementos.find((e) => e.nome === nome)?.texto.trim() || null;
  const autores = elementos
    .filter((e) => e.nome === 'creator')
    .map((e) => e.texto.trim())
    .filter(Boolean);
  const metadados: MetadadosEpub = {
    titulo: primeiro('title'),
    autor: autores.length ? autores.join(', ') : null,
    idioma: primeiro('language'),
  };

  const manifesto = new Map<string, { href: string; properties: string[] }>();
  for (const el of elementos) {
    if (el.nome === 'item' && el.attrs.id && el.attrs.href) {
      manifesto.set(el.attrs.id, {
        href: el.attrs.href,
        properties: tokens(el.attrs.properties),
      });
    }
  }

  const espinha = elementos
    .filter((e) => e.nome === 'itemref' && e.attrs.idref)
    .map((e) => ({ item: manifesto.get(e.attrs.idref ?? ''), linear: e.attrs.linear }))
    .filter(
      (r): r is { item: { href: string; properties: string[] }; linear: string | undefined } =>
        Boolean(r.item)
    );
  if (espinha.length === 0) throw new ErroEpub('sem_espinha');

  // Recursos excluídos por inteiro: <guide> do EPUB 2 e, mais abaixo, landmarks do nav.
  const excluidos = new Set<string>();
  for (const el of elementos) {
    if (el.nome === 'reference' && el.attrs.href && TIPOS_EXCLUIDOS.has(el.attrs.type ?? '')) {
      excluidos.add(resolver(dirOpf, el.attrs.href));
    }
  }

  const nav = [...manifesto.values()].find((i) => i.properties.includes('nav'));
  const caminhoNav = nav ? resolver(dirOpf, nav.href) : null;
  const caminhos = espinha.map((r) => resolver(dirOpf, r.item.href));
  const brutos = espinha.map((r) => `${dirOpf}${r.item.href}`.split('#')[0] ?? '');
  const queridos = new Set([...caminhos, ...brutos, ...(caminhoNav ? [caminhoNav] : [])]);
  const arquivos = descompactar(bytes, (nome) => queridos.has(nome));

  if (caminhoNav) {
    const xmlNav = lerTexto(arquivos, caminhoNav);
    if (xmlNav) {
      let emLandmarks = 0;
      const parser = new Parser(
        {
          onopentag(nome, attrs) {
            if (nome === 'nav') {
              emLandmarks = tokens(attrs['epub:type']).includes('landmarks')
                ? 1
                : emLandmarks
                  ? emLandmarks + 1
                  : 0;
            }
            if (emLandmarks && nome === 'a' && attrs.href) {
              if (tokens(attrs['epub:type']).some((t) => TIPOS_EXCLUIDOS.has(t))) {
                excluidos.add(resolver(diretorioDe(caminhoNav), attrs.href));
              }
            }
          },
          onclosetag(nome) {
            if (nome === 'nav' && emLandmarks) emLandmarks--;
          },
        },
        { decodeEntities: true, recognizeSelfClosing: true }
      );
      parser.write(xmlNav);
      parser.end();
    }
  }

  const recursos: RecursoIndice[] = [];
  let total = 0;
  let amostra = '';
  espinha.forEach((r, i) => {
    const href = caminhos[i] ?? '';
    const foraPorRecurso =
      r.linear === 'no' || r.item.properties.includes('nav') || excluidos.has(href);
    const xhtml = lerTexto(arquivos, href) ?? lerTexto(arquivos, brutos[i] ?? '');
    const texto = foraPorRecurso || !xhtml ? '' : textoDoCorpo(xhtml);
    const caracteres = contar(texto);
    if (caracteres > 0 && amostra.length < 280)
      amostra = `${amostra} ${texto}`.trim().slice(0, 280);
    recursos.push({ href, inicio: total, caracteres, incluido: caracteres > 0 });
    total += caracteres;
  });

  return { metadados, recursos, total, amostraInicial: amostra };
}

/**
 * Onde cai cada âncora (`OEBPS/livro.xhtml#cap2`) dentro do próprio arquivo, em caracteres do
 * conteúdo, contados como o índice conta (`Q-02.11`). Há EPUBs com o livro inteiro num arquivo e
 * os capítulos por âncora: sem isto, o sumário não teria página nem diria o capítulo de um trecho.
 * Âncora que não existe fica de fora. Só lê os arquivos que as âncoras pedem.
 */
export function ancorasDoEpub(bytes: Uint8Array, hrefs: readonly string[]): Record<string, number> {
  const porArquivo = new Map<string, Set<string>>();
  for (const href of hrefs) {
    const a = ancoraDoHref(href);
    if (!a) continue;
    const ids = porArquivo.get(a.arquivo) ?? new Set<string>();
    ids.add(a.id);
    porArquivo.set(a.arquivo, ids);
  }
  if (porArquivo.size === 0) return {};
  const arquivos = descompactar(bytes, (nome) => porArquivo.has(nome));
  const ancoras: Record<string, number> = {};
  for (const [caminho, ids] of porArquivo) {
    const xhtml = lerTexto(arquivos, caminho);
    if (!xhtml) continue;
    for (const [id, offset] of lerCorpo(xhtml, ids).marcas) {
      ancoras[chaveDaAncora({ arquivo: caminho, id })] = offset;
    }
  }
  return ancoras;
}

/** Os elementos do OPF e a pasta dele; null se o arquivo não leva até lá. */
function abrirOpf(bytes: Uint8Array): { elementos: Elemento[]; dir: string } | null {
  const meta = descompactar(bytes, (nome) => nome === 'META-INF/container.xml');
  const container = lerTexto(meta, 'META-INF/container.xml');
  if (!container) return null;
  const caminho = elementosXml(container).find((e) => e.nome === 'rootfile')?.attrs['full-path'];
  if (!caminho) return null;
  const opf = lerTexto(
    descompactar(bytes, (nome) => nome === caminho),
    caminho
  );
  return opf ? { elementos: elementosXml(opf), dir: diretorioDe(caminho) } : null;
}

// A capa que o próprio arquivo traz, para a leitora poder escolher entre ela e a capa desenhada
// pelo app. Nunca lança: arquivo sem capa, quebrado ou com capa num formato que o app não mostra
// devolve null, e a importação segue com a capa desenhada.

export type ExtensaoCapa = 'jpg' | 'png' | 'gif' | 'webp';
export type CapaEpub = { bytes: Uint8Array; extensao: ExtensaoCapa };

const EXTENSAO_POR_TIPO: Record<string, ExtensaoCapa> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

type ItemDoManifesto = { id: string; href: string; tipo: string; properties: string[] };

/** A capa declarada no EPUB (EPUB 3 `cover-image`, EPUB 2 `<meta name="cover">`) ou, sem
 * declaração, uma imagem com "cover" ou "capa" no nome. */
export function extrairCapaEpub(bytes: Uint8Array): CapaEpub | null {
  try {
    const opf = abrirOpf(bytes);
    if (!opf) return null;
    const { elementos, dir } = opf;

    const itens: ItemDoManifesto[] = elementos
      .filter((e) => e.nome === 'item' && e.attrs.id && e.attrs.href)
      .map((e) => ({
        id: e.attrs.id ?? '',
        href: e.attrs.href ?? '',
        tipo: (e.attrs['media-type'] ?? '').toLowerCase(),
        properties: tokens(e.attrs.properties),
      }));
    const idDoMeta = elementos.find((e) => e.nome === 'meta' && e.attrs.name === 'cover')?.attrs
      .content;
    const imagem = (i: ItemDoManifesto) => i.tipo.startsWith('image/');
    const declarada =
      itens.find((i) => i.properties.includes('cover-image')) ??
      itens.find((i) => i.id === idDoMeta);
    const escolhida =
      declarada ?? itens.find((i) => imagem(i) && /cover|capa/i.test(`${i.id} ${i.href}`));
    if (!escolhida) return null;

    const extensao = EXTENSAO_POR_TIPO[escolhida.tipo];
    if (!extensao) return null;
    const caminho = resolver(dir, escolhida.href);
    const arquivo = descompactar(bytes, (nome) => nome === caminho)[caminho];
    return arquivo && arquivo.byteLength > 0 ? { bytes: arquivo, extensao } : null;
  } catch {
    return null;
  }
}

// O que o arquivo diz sobre si mesmo, para o verso da ficha do livro (Info). Só lê o OPF; campo
// que o arquivo não traz fica null, e nada aqui é deduzido.

export type FichaDoArquivo = {
  sinopse: string | null;
  assuntos: string[];
  serie: { nome: string; volume: string | null } | null;
  traducao: string | null;
  ilustracao: string | null;
  editora: string | null;
  isbn: string | null;
  direitos: string | null;
  /** De onde o arquivo veio: a fonte declarada ou um identificador que é endereço. */
  origem: string | null;
  /** A data do arquivo, como veio (ISO). É desta edição digital, não a da obra. */
  data: string | null;
};

const semMarcacao = (texto: string) =>
  texto
    .replace(/<\/(p|div|li)>|<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

/** Nunca lança: arquivo quebrado devolve null, e a tela mostra só o que o app já sabe. */
export function lerFichaDoEpub(bytes: Uint8Array): FichaDoArquivo | null {
  try {
    const opf = abrirOpf(bytes);
    if (!opf) return null;
    const { elementos } = opf;
    const todos = (nome: string) => elementos.filter((e) => e.nome === nome && e.texto.trim());
    const primeiro = (nome: string) => todos(nome)[0]?.texto.trim() ?? null;
    const metas = elementos.filter((e) => e.nome === 'meta');
    const metaDe = (id: string | undefined, propriedade: string) =>
      id
        ? metas.find((m) => m.attrs.refines === `#${id}` && m.attrs.property === propriedade)
        : undefined;
    // O papel de quem contribuiu: atributo no EPUB 2, `<meta refines>` no EPUB 3.
    const comPapel = (papel: string) =>
      [...todos('contributor'), ...todos('creator')]
        .filter((e) => (e.attrs['opf:role'] ?? metaDe(e.attrs.id, 'role')?.texto.trim()) === papel)
        .map((e) => e.texto.trim())
        .join(', ') || null;

    const calibre = (nome: string) =>
      metas.find((m) => m.attrs.name === `calibre:${nome}`)?.attrs.content?.trim() || null;
    const colecao = metas.find((m) => m.attrs.property === 'belongs-to-collection');
    const nomeDaSerie = colecao?.texto.trim() || calibre('series');
    const volume = colecao
      ? metaDe(colecao.attrs.id, 'group-position')?.texto.trim() || null
      : calibre('series_index');

    const ids = todos('identifier').map((e) => ({
      valor: e.texto.trim(),
      isbn: /isbn/i.test(`${e.attrs['opf:scheme'] ?? ''} ${e.texto}`),
    }));
    const isbn = ids
      .map((i) => ({ ...i, numero: i.valor.replace(/^urn:isbn:|^isbn:?\s*/i, '') }))
      .find((i) => {
        const digitos = i.numero.replace(/[-\s]/g, '');
        return /^97[89]\d{10}$/.test(digitos) || (i.isbn && /^\d{9}[\dXx]$/.test(digitos));
      })?.numero;

    const descricao = semMarcacao(primeiro('description') ?? '');
    return {
      sinopse: descricao || null,
      assuntos: [...new Set(todos('subject').map((e) => e.texto.replace(/\s+/g, ' ').trim()))],
      serie: nomeDaSerie
        ? { nome: nomeDaSerie, volume: volume?.replace(/\.0+$/, '') || null }
        : null,
      traducao: comPapel('trl'),
      ilustracao: comPapel('ill'),
      editora: primeiro('publisher'),
      isbn: isbn ?? null,
      direitos: primeiro('rights'),
      origem: primeiro('source') ?? ids.find((i) => /^https?:\/\//.test(i.valor))?.valor ?? null,
      data: primeiro('date'),
    };
  } catch {
    return null;
  }
}
