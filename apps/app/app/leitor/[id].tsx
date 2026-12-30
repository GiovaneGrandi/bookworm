import {
  type Aba,
  acaoDoToque,
  alvoDaPagina,
  aoMoverNaConsulta,
  aplicar,
  assinaturaDoTexto,
  type Consulta,
  corDaTemperatura,
  type ItemDoSumario,
  idiomaDoLivro,
  ondeEstaLendo,
  paginaCanonica,
  paginaDoLugar,
  paraReadium,
  posicaoEmCaracteres,
  saltar,
  sumarioComPaginas,
  totalDePaginas,
} from '@bookworm/core';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Image, Keyboard, Pressable, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  type File as ArquivoReadium,
  type DecorationGroup,
  type Locator,
  ReadiumView,
  type ReadiumViewRef,
} from 'react-native-readium';
import Animated, { useAnimatedStyle, useReducedMotion, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import {
  esquecerLugar,
  marcarLugar,
  segurarLugar,
  voltarAoLugar,
} from '../../modules/leitor-nativo/src';
import { useBuscaNoLivro } from '../../src/buscaNoLivro';
import { BwAncora } from '../../src/componentes/BwAncora';
import { BwBarraDeNavegacao } from '../../src/componentes/BwBarraDeNavegacao';
import { BwBotoesDaLeitura } from '../../src/componentes/BwBotoesDaLeitura';
import { BwDobraDaPagina } from '../../src/componentes/BwDobraDaPagina';
import {
  BwIconeDeAjustes,
  BwIconeDeBusca,
  BwIconeDeEstudo,
} from '../../src/componentes/BwIconesDoLeitor';
import { BwLugarNoLeitor, type LugarNoLeitor } from '../../src/componentes/BwLugarNoLeitor';
import { BwPainelLeitura } from '../../src/componentes/BwPainelLeitura';
import { useTransicaoDaMesa } from '../../src/componentes/BwTransicaoDaMesa';
import { BwBalaoDaNota } from '../../src/componentes/estojo/BwBalaoDaNota';
import { BwEstojo } from '../../src/componentes/estojo/BwEstojo';
import { useEstojo } from '../../src/componentes/estojo/useEstojo';
import { BwEtiquetaEstudo } from '../../src/componentes/estudo/BwEtiquetaEstudo';
import { BwFichaEstudo } from '../../src/componentes/estudo/BwFichaEstudo';
import { useModoEstudo } from '../../src/componentes/estudo/useModoEstudo';
import { BwFichaDoLivro } from '../../src/componentes/indice/BwFichaDoLivro';
import { BwPassadorDaBusca } from '../../src/componentes/indice/BwPassadorDaBusca';
import { BwTiraDeVolta } from '../../src/componentes/indice/BwTiraDeVolta';
import { BwCartaoDaSessao } from '../../src/componentes/sessao/BwCartaoDaSessao';
import { BwFaixaDaSessao } from '../../src/componentes/sessao/BwFaixaDaSessao';
import { BwFichaDeInicio } from '../../src/componentes/sessao/BwFichaDeInicio';
import { BwRodapeDoChecar } from '../../src/componentes/sessao/BwRodapeDoChecar';
import { useSessao } from '../../src/componentes/sessao/useSessao';
import { useAlturaDoTeclado } from '../../src/componentes/useAlturaDoTeclado';
import { useAparelhoDoLeitor } from '../../src/componentes/useAparelhoDoLeitor';
import { useBordaDaRolagem } from '../../src/componentes/useBordaDaRolagem';
import { useMetades } from '../../src/componentes/useMetades';
import { usePousarNaMesa } from '../../src/componentes/usePousarNaMesa';
import { usePreferenciasDoLeitor } from '../../src/componentes/usePreferenciasDoLeitor';
import { medirAncoras } from '../../src/dados/ancoras';
import {
  carregarIndice,
  lerAjustesDaMesa,
  lerLocator,
  salvarPosicao,
  useAjustesDaMesa,
} from '../../src/dados/leitura';
import { tirarDaGaveta, useObra } from '../../src/dados/obras';
import type { Destaque, Obra } from '../../src/dados/schema';
import { type AbaDoIndice, hrefsComAncora, locatorDoLugar } from '../../src/indiceDoLivro';
import {
  arranjoDoLeitor,
  COLUNA_DE_UMA_PAGINA,
  FAIXA_DA_DOBRA,
  ladoOposto,
  leitorDividido,
} from '../../src/janela';
import { abrirAjustes, ondeReabrir, ondeVoltar } from '../../src/leitor';
import { ALVO_MINIMO } from '../../src/tema/geometria';
import { corDaCamadaDeBrilho, corDaCamadaDeLuz, tintaDoTrecho } from '../../src/tema/leitura';
import { tipo } from '../../src/tema/tipografia';

/** RN-02.13: sem interação por 3 segundos, os controles se recolhem. */
const RECOLHER_EM_MS = 3000;
/**
 * Depois de um ajuste do painel, o Readium repagina sem emitir posição e se reposiciona pela
 * página corrente, com desvio. Este é o tempo de esperar a repaginação antes de voltar à posição
 * da leitora; um evento de posição dentro da janela é efeito do retorno, não virada de página.
 */
const REPAGINACAO_MS = 500;
const JANELA_DO_RETORNO_MS = 1500;
/** Trocar entre virar e rolar monta as folhas de novo; este é o tempo de elas assentarem. */
const FOLHAS_NOVAS_MS = 1000;
/**
 * Um salto (busca, sumário, página, grifo) leva o Readium a outro capítulo, o que pode levar um
 * instante; as posições que chegam nesta janela são do próprio salto, não da leitora virando.
 */
const JANELA_DO_SALTO_MS = 2000;
/** O grão do papel: um ladrilho de pontinhos, repetido por cima da página nos temas claros. */
const GRAO = require('../../assets/leitor/grao.png');

/** Mais que isto, o dedo está arrastando a página, não tocando. */
const TOQUE_FIRME_DP = 15;
/** O segundo toque, para valer como duplo: em até quanto tempo e a que distância do primeiro. */
const TOQUE_DUPLO_MS = 280;
const TOQUE_DUPLO_DP = 36;
/** O vão entre o trecho e o estojo: cabe a alça da seleção. */
const FOLGA_DO_TRECHO = 36;
/** A página nunca sobe tanto que o trecho encoste no topo da tela. */
const TOPO_DO_TRECHO = 108;
/**
 * Uma ação sem rótulo: o bastante para o Readium trocar o menu de seleção do Android pelo do app,
 * que fica vazio (ver o patch). Quem oferece as ações é o estojo.
 */
const SEM_MENU_DO_SISTEMA = [{ id: 'estojo', label: '' }];

/** O PDF não tem índice de caracteres: o sumário dele fica sem páginas canônicas. */
const SEM_INDICE = { recursos: [], total: 0 };

export default function Leitor() {
  const { id, checar } = useLocalSearchParams<{ id: string; checar?: string }>();
  const obra = useObra(id);
  // A obra chega de uma live query; o leitor só monta quando ela existe, com o arquivo e a
  // posição salvos naquele instante (a posição muda a cada página e não pode reabrir o livro).
  return obra ? <LeitorFixo obra={obra} checar={checar === '1'} /> : <View style={{ flex: 1 }} />;
}

/** `checar`: aberto da bandeja só para conferir a importação (RN-02.1h), sem sessão nenhuma. */
type PropsDoLeitor = { obra: Obra; checar: boolean };

/**
 * A obra muda no banco a cada página salva (posição, progresso), mas o leitor só lê dela o que é
 * fixo; posição e progresso só valem como ponto de partida. Sem isto, cada virada redesenhava o
 * leitor inteiro uma segunda vez.
 */
const LeitorFixo = memo(
  LeitorDaObra,
  (a: PropsDoLeitor, b: PropsDoLeitor) =>
    a.checar === b.checar &&
    a.obra.id === b.obra.id &&
    a.obra.caminho === b.obra.caminho &&
    a.obra.formato === b.obra.formato &&
    a.obra.titulo === b.obra.titulo
);

function LeitorDaObra({ obra, checar }: PropsDoLeitor) {
  const { theme } = useUnistyles();
  const { top, bottom } = useSafeAreaInsets();
  const janela = useMetades();
  const { largura: width, altura: height, concha } = janela;
  // RN-DV.21: o Flip meio dobrado, com o texto na metade em pé e os botões na deitada.
  const dividido = leitorDividido(janela);
  const teclado = useAlturaDoTeclado();
  const { p, mudarPreferencias, temaAgora, temperaturaAgora } = usePreferenciasDoLeitor();
  const router = useRouter();
  // A sessão de leitura (RN-03.5). O início manual vale como estava ao abrir: mudar a chave na
  // mesa só vale para sessões novas (RN-03.5d).
  const [inicioManual] = useState(() => lerAjustesDaMesa().inicioManual);
  const { pedirComentario } = useAjustesDaMesa();
  const paginaDaLeitora = useRef<() => number | null>(() => null);
  const sessao = useSessao({
    obraId: obra.id,
    checar,
    inicioManual,
    pedirComentario,
    paginaAgora: () => paginaDaLeitora.current(),
  });
  // Cada tentativa de virar com o livro travado faz a ficha de início saltar.
  const [chamado, setChamado] = useState(0);
  const tema = theme.leitura[temaAgora];
  const pousar = usePousarNaMesa(tema.fundo, undefined, sessao.sair);
  const { chegou } = useTransicaoDaMesa();
  const [controles, setControles] = useState(false);
  // O grupo do painel aberto pelo ícone do cabeçalho; null com a persiana recolhida.
  const [painel, setPainel] = useState<Aba | null>(null);
  // A última ficha aberta: os ajustes reabrem nela.
  const ultimaFicha = useRef<Aba | null>(null);
  // A ficha do modo estudo, aberta pelo botão próprio do cabeçalho (RN-02.29).
  const [fichaEstudo, setFichaEstudo] = useState(false);
  // A ficha do livro (LEI-13), aberta pela lupa: busca, sumário e grifos.
  const [fichaDoLivro, setFichaDoLivro] = useState<AbaDoIndice | null>(null);
  const ultimaAbaDoLivro = useRef<AbaDoIndice>('buscar');
  const verFicha = (aba: Aba) => {
    ultimaFicha.current = aba;
    setFichaEstudo(false);
    setPainel(aba);
  };
  const [locator, setLocator] = useState<Locator | undefined>(() => lerLocator(obra.locator));
  const [progresso, setProgresso] = useState(obra.progresso);
  const [posicoesPdf, setPosicoesPdf] = useState<Locator[]>([]);
  const paginasPdf = posicoesPdf.length;
  const [sumario, setSumario] = useState<ItemDoSumario[]>([]);
  const montado = useRef(true);
  useEffect(
    () => () => {
      montado.current = false;
    },
    []
  );
  const primeiraPosicao = useRef(true);
  // Os 10 s de texto na tela que, no início automático, abrem a sessão (RN-03.5d).
  const paraDeEsperar = useRef<(() => void) | null>(null);
  useEffect(() => () => paraDeEsperar.current?.(), []);
  const readium = useRef<ReadiumViewRef>(null);
  // RN-03.5: com o livro travado, nada vira a página (toque, volume, borda); a ficha salta.
  const podeVirar = () => {
    if (!sessao.travado) return true;
    setChamado((n) => n + 1);
    return false;
  };
  const somDaVirada = useAparelhoDoLeitor(p, readium, podeVirar);
  // A posição da leitora (RN-02.9): só muda quando ela vira a página. Um ajuste do painel
  // repagina o texto, e o Readium se reposiciona a partir da página corrente, já deslocada; em
  // vários ajustes seguidos o erro acumula. Guardar a posição de antes e voltar a ela depois de
  // cada repaginação é o que faz valer RN-02.16e: nenhum ajuste altera a posição.
  const posicaoDaLeitora = useRef<Locator | undefined>(lerLocator(obra.locator));
  // A paginação em que essa posição foi guardada: o ajuste do texto e a largura da janela.
  const paginacaoDaPosicao = useRef<string | null>(null);
  const repaginandoAte = useRef(0);
  // A última posição que o Readium emitiu, mesmo repaginando: depois da volta, é a página à vista.
  const ultimaEmitida = useRef<Locator | undefined>(undefined);
  // RN-02.9a: um salto é consulta. O marcador (a posição salva) fica onde ela lia até ela
  // continuar lendo do ponto novo; a tira de volta mostra de onde ela saiu.
  const [consulta, setConsulta] = useState<Consulta<Locator>>(null);
  const consultaAgora = useRef<Consulta<Locator>>(null);
  const mudarConsulta = (nova: Consulta<Locator>) => {
    consultaAgora.current = nova;
    setConsulta(nova);
  };
  const saltandoAte = useRef(0);
  // O segundo passo de um salto para um trecho noutro arquivo (ver `saltarPara`).
  const trechoDoSalto = useRef<Locator | null>(null);
  // A busca no texto do Readium, e o achado aberto (o passador fica no rodapé enquanto houver um).
  const busca = useBuscaNoLivro(readium);
  const [termo, setTermo] = useState('');
  const [achado, setAchado] = useState<number | null>(null);
  // O idioma declarado pelo EPUB, só depois de a publicação abrir: o modo estudo espera por ele.
  const [idiomaLido, setIdiomaLido] = useState<string | null>(null);
  const idioma = idiomaLido ?? 'pt';
  const estojo = useEstojo(obra.id, {
    escuro: tema.escuro,
    corDoLapis: tema.acento,
    animado: p.retornoSensorial,
    centro: { x: width / 2, y: height / 2 },
  });
  const epub = obra.formato === 'epub';
  // RN-DV.14 e RN-DV.25: com o aparelho aberto, duas páginas, ou uma coluna por cima da dobra. O
  // que se abre durante a leitura pousa na página da direita, ou embaixo com uma página só.
  const arranjo = arranjoDoLeitor(janela, p, epub);
  const duasPaginas = arranjo === 'duas_paginas';
  const umaPagina = arranjo === 'uma_pagina';
  const aberto = arranjo !== 'folha';
  // RN-DV.20: no Flip, o que se abre do menu também fica embaixo, com o texto à vista em cima. Com o
  // teclado aberto não sobra metade de baixo: a folha vai para a tela toda até ele fechar.
  const lugarDoPainel: LugarNoLeitor = concha
    ? teclado > 0
      ? 'tela'
      : 'baixo'
    : !aberto
      ? 'tela'
      : umaPagina
        ? 'baixo'
        : 'direita';
  const lugarDaPeca: LugarNoLeitor = !aberto ? 'tela' : umaPagina ? 'coluna' : 'direita';
  const lugarDoEstojo: LugarNoLeitor = duasPaginas
    ? ladoOposto(estojo.aberto?.x, width)
    : lugarDaPeca;

  // Se o estojo fosse cobrir o trecho, a página sobe o que falta para ele continuar à vista.
  const [alturaDoEstojo, setAlturaDoEstojo] = useState(0);
  // Na página oposta, ele nunca cobre (RN-DV.14).
  const fundoDoTrecho = duasPaginas ? 0 : (estojo.aberto?.fundo ?? 0);
  const subida = Math.max(
    0,
    Math.min(
      fundoDoTrecho + FOLGA_DO_TRECHO - (height - alturaDoEstojo),
      fundoDoTrecho - TOPO_DO_TRECHO
    )
  );
  const reduzir = useReducedMotion();
  const estiloDaSubida = useAnimatedStyle(() => ({
    transform: [{ translateY: withTiming(-subida, { duration: reduzir ? 0 : 220 }) }],
  }));
  // O primeiro toque no meio espera um instante para saber se vem outro (dicionário).
  const primeiroToque = useRef<{ x: number; y: number; espera: ReturnType<typeof setTimeout> }>(
    null
  );
  useEffect(
    () => () => {
      if (primeiroToque.current) clearTimeout(primeiroToque.current.espera);
    },
    []
  );

  const indice = useMemo(() => (epub ? carregarIndice(obra.id) : null), [epub, obra.id]);
  // A página canônica da leitora (RN-03.2), para a sessão saber onde começou e onde parou.
  // Numa consulta (RN-02.9a) ela ainda lê no marcador: as páginas saltadas não contam.
  paginaDaLeitora.current = () => {
    const l = ondeEstaLendo(consultaAgora.current, posicaoDaLeitora.current);
    if (!l) return null;
    if (epub && indice) {
      return paginaCanonica(
        posicaoEmCaracteres(indice, l.href, l.locations?.progression ?? 0) ?? 0
      );
    }
    return l.locations?.position ?? null;
  };
  const [arquivo] = useState<ArquivoReadium>(() => ({
    url: obra.caminho,
    initialLocation: ondeReabrir(lerLocator(obra.locator)),
  }));

  // Controles revelados se recolhem sozinhos, menos com o painel ou uma ficha aberta.
  useEffect(() => {
    if (!controles || painel || fichaEstudo || fichaDoLivro) return undefined;
    const espera = setTimeout(() => setControles(false), RECOLHER_EM_MS);
    return () => clearTimeout(espera);
  }, [controles, painel, fichaEstudo, fichaDoLivro]);

  // Com o painel aberto, o voltar do sistema fecha o painel antes de pousar o livro.
  useFocusEffect(
    useCallback(() => {
      if (!painel && !fichaEstudo && !fichaDoLivro && achado === null && !sessao.cartao) {
        return undefined;
      }
      const assinatura = BackHandler.addEventListener('hardwareBackPress', () => {
        if (sessao.cartao) {
          sessao.responder(null); // o voltar pula o cartão e segue para onde ia
        } else if (painel || fichaEstudo || fichaDoLivro) {
          setPainel(null);
          setFichaEstudo(false);
          setFichaDoLivro(null);
        } else {
          setAchado(null); // o voltar fecha a busca do rodapé
        }
        return true;
      });
      return () => assinatura.remove();
    }, [painel, fichaEstudo, fichaDoLivro, achado, sessao.cartao, sessao.responder])
  );

  // O toque na página só é ouvido com os controles recolhidos: se ficasse ativo com eles à vista,
  // cancelaria os botões por cima da página, e quem recolhe é a camada `fecharControles`. O meio
  // abre os controles; as bordas viram a página conforme as zonas escolhidas no painel (o
  // Readium não vira mais sozinho nas bordas: ver o patch em `patches/`).
  const toque = Gesture.Tap()
    .enabled(!controles && !painel && !estojo.aberto)
    .maxDuration(300)
    .maxDistance(TOQUE_FIRME_DP)
    .runOnJS(true)
    .onEnd((e, ok) => {
      if (!ok) return;
      tocar({ x: e.absoluteX, y: e.absoluteY }, e.x / width);
    });

  async function tocar(ponto: { x: number; y: number }, fracao: number) {
    sessao.tocou();
    const anterior = primeiroToque.current;
    if (anterior) {
      clearTimeout(anterior.espera);
      primeiroToque.current = null;
      if (Math.hypot(ponto.x - anterior.x, ponto.y - anterior.y) < TOQUE_DUPLO_DP) {
        estojo.procurarPalavra(ponto);
        return;
      }
    }
    const acao = acaoDoToque(fracao, p.zonasDeToque, p.rolagem);
    if (acao !== 'controles' && !podeVirar()) return;
    if (acao === 'controles' && epub) {
      primeiroToque.current = {
        ...ponto,
        espera: setTimeout(async () => {
          primeiroToque.current = null;
          if (await estudo.tocar(ponto)) return; // RN-02.34: a tira dobrada abre e fecha
          if (!(await estojo.tocarGrifo(ponto))) setControles(true);
        }, TOQUE_DUPLO_MS),
      };
      return;
    }
    // Nas bordas a virada é na hora: ali não há toque duplo, só o grifo tem preferência.
    if (epub && ((await estudo.tocar(ponto)) || (await estojo.tocarGrifo(ponto)))) return;
    if (acao === 'controles') setControles(true);
    else if (acao === 'avancar') readium.current?.goForward();
    else if (acao === 'voltar') readium.current?.goBackward();
  }

  // Abrir ou fechar dois dedos sobre a página muda o corpo da letra, meio pixel por degrau,
  // aplicado ao soltar: repaginar a cada quadro do gesto seria pesado demais.
  const pinca = Gesture.Pinch()
    .runOnJS(true)
    .onEnd((e) => {
      const degraus = Math.round(Math.log2(e.scale) * 4);
      if (degraus !== 0) {
        mudarPreferencias(aplicar(p, { ajusteCorpo: p.ajusteCorpo + degraus * 0.5 }));
      }
    });

  // Rolando, puxar além da borda da folha passa ao capítulo vizinho (RN-02.16h).
  const borda = useBordaDaRolagem({
    rolagem: p.rolagem,
    href: locator?.href,
    habilitado: !controles && !painel && !estojo.aberto,
    readium,
    podeVirar,
  });

  // Paginado, o gesto nativo deixa o Readium virar a página por arrasto junto do toque no meio.
  // Rolando, qualquer gesto nativo aqui cancela o arrasto vertical dentro da página (a WebView
  // recebia o toque e logo um cancelamento, e o texto não descia): ficam só o toque e a pinça.
  const gestosDaPagina = p.rolagem
    ? Gesture.Simultaneous(toque, pinca, borda)
    : Gesture.Simultaneous(toque, pinca, Gesture.Native());

  // Travado (RN-03.5), uma camada por cima da página fica com todo toque: o arrasto não chega
  // ao Readium (nem vira, nem rola) e só faz a ficha de início saltar; o toque segue as zonas.
  const trava = Gesture.Simultaneous(
    Gesture.Tap()
      .maxDuration(300)
      .maxDistance(TOQUE_FIRME_DP)
      .runOnJS(true)
      .onEnd((e, ok) => {
        if (ok) tocar({ x: e.absoluteX, y: e.absoluteY }, e.x / width);
      }),
    Gesture.Pan()
      .minDistance(TOQUE_FIRME_DP)
      .runOnJS(true)
      .onEnd(() => setChamado((n) => n + 1))
  );

  function fecharControles() {
    Keyboard.dismiss();
    setPainel(null);
    setFichaEstudo(false);
    setFichaDoLivro(null);
    setControles(false);
  }

  function abrirFichaDoLivro(aba: AbaDoIndice) {
    ultimaAbaDoLivro.current = aba;
    setFichaEstudo(false);
    setFichaDoLivro(aba);
  }

  /** Ir a outro ponto do livro sem mover o marcador (RN-02.9a). */
  function saltarPara(alvo: Locator | undefined) {
    if (!alvo) return;
    const ondeLia = posicaoDaLeitora.current;
    if (ondeLia) mudarConsulta(saltar(consultaAgora.current, ondeLia));
    saltandoAte.current = Date.now() + JANELA_DO_SALTO_MS;
    Keyboard.dismiss();
    setFichaDoLivro(null);
    setControles(false);
    // Um trecho (achado da busca, grifo) noutro arquivo: o Readium abre o arquivo pelo fim e não
    // procura o trecho. Então são dois passos: o arquivo, pela fração; chegando lá, o trecho.
    const outroArquivo = alvo.href !== posicaoDaLeitora.current?.href;
    if (alvo.text?.highlight && outroArquivo) {
      trechoDoSalto.current = alvo;
      const { text: _trecho, ...soOArquivo } = alvo;
      readium.current?.goTo(soOArquivo);
      return;
    }
    trechoDoSalto.current = null;
    readium.current?.goTo(alvo);
  }

  function voltarAoMarcador() {
    const c = consultaAgora.current;
    if (!c) return;
    mudarConsulta(null);
    fecharBusca();
    saltandoAte.current = Date.now() + JANELA_DO_SALTO_MS;
    setFichaDoLivro(null);
    setControles(false);
    const volta = ondeReabrir(c.marcador);
    if (volta) readium.current?.goTo(volta);
  }

  function abrirAchado(i: number) {
    const alvo = busca.achados[i];
    if (!alvo) return;
    setAchado(i);
    saltarPara(alvo.locator);
  }

  function proximoAchado() {
    if (achado !== null && achado + 1 < busca.achados.length) abrirAchado(achado + 1);
  }

  function fecharBusca() {
    setAchado(null);
  }

  function mudarTermo(novo: string) {
    sessao.tocou();
    setTermo(novo);
    setAchado(null);
  }

  /** Página N: no EPUB, a página canônica pelo índice; no PDF, a página do próprio arquivo. */
  function irAPagina(pagina: number) {
    if (epub) {
      const lugar = indice && alvoDaPagina(indice, pagina);
      if (lugar) saltarPara(locatorDoLugar(lugar));
    } else saltarPara(posicoesPdf[pagina - 1]);
  }

  function irAoSumario(item: ItemDoSumario) {
    if (!epub) {
      // No PDF, o sumário aponta para a página do arquivo: "relatorio.pdf#page=12".
      const pagina = Number(item.href.match(/page=(\d+)/)?.[1] ?? 1);
      saltarPara(posicoesPdf[pagina - 1] ?? posicoesPdf[0]);
      return;
    }
    // Com âncora (`livro.xhtml#cap2`), o leitor vai até ela; sem, ao começo do arquivo.
    saltarPara({
      href: item.href,
      type: 'application/xhtml+xml',
      ...(item.href.includes('#') ? {} : { locations: { progression: 0 } }),
    });
  }

  function abrirGrifo(grifo: Destaque) {
    saltarPara(lerLocator(grifo.locator));
  }

  function aoMudarPosicao(novo: Locator) {
    ultimaEmitida.current = novo;
    if (Date.now() < repaginandoAte.current) return; // efeito do retorno à posição da leitora
    const doSalto = Date.now() < saltandoAte.current;
    const virou =
      !doSalto &&
      !primeiraPosicao.current &&
      (novo.href !== locator?.href || novo.locations?.position !== locator?.locations?.position);
    if (primeiraPosicao.current) paraDeEsperar.current = sessao.textoPronto() ?? null;
    primeiraPosicao.current = false;
    posicaoDaLeitora.current = novo;
    paginacaoDaPosicao.current = paginacao;
    if (virou || doSalto) sessao.virou(); // interação; no início automático, abre a sessão
    const trecho = trechoDoSalto.current;
    if (doSalto && trecho && trecho.href === novo.href) {
      trechoDoSalto.current = null;
      saltandoAte.current = Date.now() + JANELA_DO_SALTO_MS;
      readium.current?.goTo(trecho);
    }
    if (epub) marcarLugar(novo.href);
    setLocator(novo);
    // Numa consulta, o marcador só anda quando ela continua lendo do ponto novo (RN-02.9a).
    // A posição do Readium é grossa (uma a cada mil e tantos caracteres): duas telas seguidas
    // podem ter a mesma. Paginado, a fração dentro do capítulo diz se a tela mudou; rolando, ela
    // muda a cada pixel, e só a posição conta.
    const andou =
      virou ||
      (!doSalto &&
        !p.rolagem &&
        novo.href === locator?.href &&
        novo.locations?.progression !== locator?.locations?.progression);
    let guardar = !doSalto && !consultaAgora.current;
    if (andou && consultaAgora.current) {
      const r = aoMoverNaConsulta(consultaAgora.current);
      mudarConsulta(r.consulta);
      guardar = r.continuou;
    }
    // Checar não guarda posição nenhuma (RN-02.1h).
    if (guardar && !checar) setProgresso(salvarPosicao(obra.id, novo, indice));
    if (virou && p.retornoSensorial) Haptics.selectionAsync(); // RN-02.17a, RN-02.17f
    if (virou) somDaVirada(); // RN-02.17b
  }

  /**
   * Repaginado e de volta à letra que ela lia, a posição guardada passa a ser a da página à vista.
   * Sem isso ficava a que o Readium anuncia no meio da dobra, já deslocada. Não é virada: não
   * vibra, não soa e não conta na sessão.
   */
  function assentarPosicao() {
    const agora = ultimaEmitida.current;
    if (!agora) return;
    posicaoDaLeitora.current = agora;
    paginacaoDaPosicao.current = paginacaoAgora.current;
    setLocator(agora);
    marcarLugar(agora.href);
    if (!consultaAgora.current && !checar) setProgresso(salvarPosicao(obra.id, agora, indice));
  }

  // Só os ajustes que redesenham o texto mexem no navegador EPUB. Luz, brilho e grão são
  // camadas por cima da página: reaplicar as preferências e repaginar a cada passo do
  // deslizante era trabalho jogado fora, dezenas de vezes por segundo.
  const texto = assinaturaDoTexto(p, temaAgora, duasPaginas);
  const paginacao = `${texto}|${width}${dividido ? '|dividido' : ''}`;
  const paginacaoAgora = useRef(paginacao);
  paginacaoAgora.current = paginacao;

  const assentarAgora = useRef(assentarPosicao);
  assentarAgora.current = assentarPosicao;

  // RN-02.16e: depois de cada ajuste do texto, a leitora volta exatamente para onde estava.
  const primeiroAjuste = useRef(true);
  const jeitoDoLugar = useRef(p.rolagem);
  // Abrir, fechar ou girar o aparelho também repagina, e vale a mesma volta (RN-DV.15).
  useEffect(() => {
    if (primeiroAjuste.current) {
      primeiroAjuste.current = false;
      return undefined;
    }
    // As posições que o Readium emitir enquanto repagina são dele, não da leitora. Sem prazo, até a
    // volta: com o app ocupado, a espera passa do tempo, e o "estou no começo" das folhas novas
    // chegava no intervalo e virava a posição dela.
    repaginandoAte.current = Number.POSITIVE_INFINITY;
    if (epub) segurarLugar();
    let assentar: ReturnType<typeof setTimeout> | undefined;
    let vale = true;
    // Trocar entre virar e rolar monta as folhas de novo, e a letra guardada fica na folha velha.
    const mesmasFolhas = jeitoDoLugar.current === p.rolagem;
    const espera = setTimeout(async () => {
      jeitoDoLugar.current = p.rolagem;
      const lugar = posicaoDaLeitora.current;
      if (epub && lugar && mesmasFolhas) {
        repaginandoAte.current = Date.now() + JANELA_DO_RETORNO_MS;
        const voltou = await voltarAoLugar(lugar.href);
        if (!vale) return;
        if (voltou) {
          assentar = setTimeout(() => assentarAgora.current(), JANELA_DO_RETORNO_MS);
          return;
        }
      }
      // PDF, iOS, página sem texto ou folhas novas: o lugar é o do locator.
      const fixa = ondeVoltar(posicaoDaLeitora.current, paginacaoDaPosicao.current === paginacao);
      if (!fixa) {
        repaginandoAte.current = 0;
        return;
      }
      const irAte = () => {
        repaginandoAte.current = Date.now() + JANELA_DO_RETORNO_MS;
        if (epub) {
          esquecerLugar();
          assentar = setTimeout(() => marcarLugar(fixa.href), JANELA_DO_RETORNO_MS);
        }
        readium.current?.goTo(fixa);
      };
      irAte();
      // Folhas novas ainda se arrumam depois da primeira ida, que para antes do lugar: vai de novo.
      if (!mesmasFolhas) {
        clearTimeout(assentar);
        assentar = setTimeout(irAte, FOLHAS_NOVAS_MS);
      }
    }, REPAGINACAO_MS);
    return () => {
      vale = false;
      clearTimeout(espera);
      clearTimeout(assentar);
    };
  }, [paginacao, epub, p.rolagem]);

  // RN-02.29: o tutor, tiras de papel vegetal (carvão nos temas escuros) com a tradução de cada
  // frase. Olha a página de novo a cada virada, ajuste do texto ou troca de tema.
  const papelDoTutor = tema.escuro ? theme.sup.carvao : theme.sup.vegetal;
  const estudo = useModoEstudo({
    obraId: obra.id,
    formato: obra.formato,
    idiomaDoLivro: idiomaLido,
    cores: {
      fundo: papelDoTutor.fundo,
      tinta: papelDoTutor.tintaFraca,
      sombra: papelDoTutor.sombra.pousado,
    },
    gatilho: `${locator?.href}|${locator?.locations?.progression}|${texto}|${temaAgora}|${width}|${dividido}`,
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: `texto` resume de `p`, `temaAgora` e `duasPaginas` só o que o navegador EPUB lê.
  const preferenciasReadium = useMemo(
    () =>
      epub
        ? {
            ...paraReadium(p, temaAgora, duasPaginas),
            theme: tema.escuro ? ('dark' as const) : ('light' as const),
            backgroundColor: tema.fundo,
            textColor: tema.tinta,
          }
        : { backgroundColor: tema.fundo },
    [epub, texto, tema]
  );

  // O achado aberto, marcado na página como o trecho que se escolhe.
  const achadoAberto = achado === null ? undefined : busca.achados[achado]?.locator;
  const decoracoes = useMemo<DecorationGroup[] | undefined>(() => {
    if (!epub) return undefined;
    const marca = tintaDoTrecho(tema.escuro);
    return [
      ...estojo.decoracoes,
      {
        name: 'busca',
        decorations: achadoAberto
          ? [
              {
                id: 'achado',
                locator: achadoAberto,
                style: { type: 'highlight', tint: marca.cor },
                extras: { mistura: marca.mistura },
              },
            ]
          : [],
      },
    ];
  }, [epub, estojo.decoracoes, achadoAberto, tema.escuro]);

  // Nada aberto por cima do texto: a tira de volta e o passador da busca aparecem.
  const textoLivre = !controles && !painel && !fichaDoLivro && !estojo.aberto;

  // A posição de agora e a página do marcador, para a ficha e a tira de volta.
  const posicaoAgora =
    epub && indice && locator
      ? posicaoEmCaracteres(indice, locator.href, locator.locations?.progression ?? 0)
      : null;
  const paginaDaVolta = (() => {
    const m = consulta?.marcador;
    if (!m) return null;
    if (epub) return indice ? paginaDoLugar(indice, m.href, m.locations?.progression) : null;
    return m.locations?.position ?? null;
  })();

  // Onde ela parou, para a ficha de início: só a página, sem o capítulo.
  const rotuloDaFicha = (() => {
    const n = paginaDaLeitora.current();
    return n ? `p. ${n}` : null;
  })();

  const rotuloDaAncora = (() => {
    if (epub && indice && locator) {
      const pagina = `p. ${paginaCanonica(posicaoAgora ?? 0)} de ${totalDePaginas(indice.total)}`;
      return locator.title ? `${pagina} · ${locator.title}` : pagina;
    }
    const n = locator?.locations?.position;
    return n ? `p. ${n}${paginasPdf ? ` de ${paginasPdf}` : ''}` : '';
  })();

  return (
    <View
      onLayout={chegou}
      // Qualquer toque no leitor (estojo, folhas, busca, painel) é ela ali (RN-03.10).
      onTouchStart={sessao.tocou}
      style={[estilos.leitor, { backgroundColor: tema.fundo, paddingTop: top }]}
    >
      <StatusBar hidden={!controles} style={tema.escuro || controles ? 'light' : 'dark'} />

      <Animated.View style={[estilos.pagina, estiloDaSubida]}>
        <GestureDetector gesture={gestosDaPagina}>
          <View style={estilos.pagina} collapsable={false}>
            <ReadiumView
              ref={readium}
              file={arquivo}
              preferences={preferenciasReadium}
              onLocationChange={aoMudarPosicao}
              onPublicationReady={(e) => {
                setPosicoesPdf(e.positions);
                const base = epub && indice ? indice : SEM_INDICE;
                setSumario(sumarioComPaginas(e.tableOfContents, base));
                // Capítulos marcados por âncora dentro de um arquivo: medidos à parte (Q-02.11),
                // o sumário ganha as páginas e a busca, o capítulo de cada trecho.
                const comAncora = epub && indice ? hrefsComAncora(e.tableOfContents) : [];
                if (comAncora.length > 0) {
                  medirAncoras(obra.caminho, comAncora).then((ancoras) => {
                    if (montado.current)
                      setSumario(sumarioComPaginas(e.tableOfContents, base, ancoras));
                  });
                }
                setIdiomaLido(idiomaDoLivro(e.metadata.language));
              }}
              decorations={decoracoes}
              selectionActions={epub ? SEM_MENU_DO_SISTEMA : undefined}
              onSelectionChange={estojo.selecaoMudou}
              style={[estilos.readium, umaPagina && estilos.coluna]}
            />
          </View>
        </GestureDetector>
      </Animated.View>

      {sessao.travado && !controles && !painel && !estojo.aberto && (
        <GestureDetector gesture={trava}>
          <View style={[estilos.camada, dividido && estilos.sobreOTexto]} collapsable={false} />
        </GestureDetector>
      )}

      {dividido ? (
        <BwBotoesDaLeitura
          altura={height / 2}
          base={bottom}
          titulo={obra.titulo}
          posicao={rotuloDaAncora}
          minutos={sessao.emCurso ? sessao.minutos : null}
          onVoltar={() => {
            if (podeVirar()) readium.current?.goBackward();
          }}
          onVirar={() => {
            if (podeVirar()) readium.current?.goForward();
          }}
          onAjustes={() => verFicha(abrirAjustes(ultimaFicha.current))}
          onEncerrar={
            sessao.emCurso && !checar
              ? () => {
                  fecharControles();
                  sessao.encerrarAgora(pousar);
                }
              : undefined
          }
        />
      ) : (
        <View style={{ paddingBottom: bottom }}>
          <BwAncora
            nivel={p.ancora}
            tema={temaAgora}
            fracao={progresso}
            rotulo={rotuloDaAncora}
            duasPaginas={duasPaginas}
          />
        </View>
      )}

      {duasPaginas && <BwDobraDaPagina />}

      {/* O grão do papel, só nos temas claros: no escuro ele viraria poeira. */}
      {p.grao && !tema.escuro && (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[estilos.camada, dividido && estilos.sobreOTexto]}
        >
          {/* No Android, repetir exige tamanho explícito: esticada por `absolute`, não desenha. */}
          <Image source={GRAO} resizeMode="repeat" style={{ width, height }} />
        </View>
      )}

      {/* A luz da leitora (RN-02.16a) e o brilho in-app (RN-02.16b): camadas sobre a página. */}
      <View
        pointerEvents="none"
        style={[
          estilos.camada,
          {
            backgroundColor: corDaCamadaDeLuz(corDaTemperatura(temperaturaAgora, 0.7)),
            mixBlendMode: 'multiply',
          },
        ]}
      />
      <View
        pointerEvents="none"
        style={[estilos.camada, { backgroundColor: corDaCamadaDeBrilho(p.brilho) }]}
      />

      {estudo.ativo && !controles && !painel && (
        <BwEtiquetaEstudo pacote={estudo.pacote} faltam={estudo.faltam} topo={top + theme.esp[1]} />
      )}

      {/* Toque fora dos controles volta ao texto. A camada cobre a tela inteira, então o alvo
          é sempre maior que ALVO_MINIMO. */}
      {(controles || painel || (lugarDoPainel !== 'tela' && fichaDoLivro)) && (
        <Pressable
          style={estilos.camada}
          onPress={fecharControles}
          accessibilityRole="button"
          accessibilityLabel="Voltar ao texto"
        />
      )}

      {controles && !painel && !fichaDoLivro && (
        <>
          {/* O título, a busca, o modo estudo e os ajustes. */}
          <View style={estilos.alto}>
            <View style={[estilos.topo, { paddingTop: top + theme.esp[1] }]}>
              <Text style={estilos.tituloObra} numberOfLines={1}>
                {obra.titulo}
              </Text>
              <BwIconeDeBusca
                onTocar={() =>
                  abrirFichaDoLivro(achado !== null ? 'buscar' : ultimaAbaDoLivro.current)
                }
              />
              <BwIconeDeEstudo
                ligado={estudo.estudo.ligado}
                onTocar={() => setFichaEstudo((aberta) => !aberta)}
              />
              <BwIconeDeAjustes onTocar={() => verFicha(abrirAjustes(ultimaFicha.current))} />
            </View>
            {fichaEstudo && (
              <View style={lugarDaPeca === 'direita' && estilos.naDireita}>
                <BwFichaEstudo
                  modo={estudo}
                  idiomaDoLivro={idioma}
                  alturaMaxima={
                    concha ? height / 2 - top - 2 * FAIXA_DA_DOBRA - ALVO_MINIMO : height * 0.7
                  }
                />
              </View>
            )}
          </View>
          {/* RN-DV.11: no leitor, a barra só aparece junto do menu. Checando, não há para onde
              ir além de voltar à bandeja. */}
          {!checar && (
            <View style={estilos.base}>
              {sessao.emCurso && (
                <BwFaixaDaSessao
                  minutos={sessao.minutos()}
                  onEncerrar={() => {
                    fecharControles();
                    sessao.encerrarAgora(pousar);
                  }}
                />
              )}
              <BwBarraDeNavegacao atual="ler" onMesa={pousar} antesDeIr={sessao.sair} />
            </View>
          )}
        </>
      )}

      {/* Depois de um salto: de onde ela saiu, e a busca no rodapé com o achado aberto. */}
      {consulta && textoLivre && (
        <BwLugarNoLeitor lugar={lugarDaPeca}>
          <BwTiraDeVolta
            pagina={paginaDaVolta}
            topo={top + theme.esp[3]}
            onVoltar={voltarAoMarcador}
          />
        </BwLugarNoLeitor>
      )}
      {achado !== null && textoLivre && (
        <BwLugarNoLeitor lugar={lugarDaPeca}>
          <BwPassadorDaBusca
            termo={busca.termo}
            indice={achado}
            total={busca.achados.length}
            bottom={bottom}
            onAnterior={() => abrirAchado(achado - 1)}
            onProximo={proximoAchado}
            onLista={() => abrirFichaDoLivro('buscar')}
            onFechar={fecharBusca}
          />
        </BwLugarNoLeitor>
      )}

      {/* Tocar na página guarda o estojo. Enquanto há um trecho sendo escolhido, a camada sai do
          caminho das alças, e o toque desfaz a seleção, o que também o guarda. A camada cobre a
          tela inteira (ALVO_MINIMO). */}
      {estojo.aberto && !estojo.aberto.viva && (
        <Pressable
          style={estilos.camada}
          onPress={estojo.aberto.folha === 'guia' ? estojo.entendiGuia : estojo.fechar}
          accessibilityRole="button"
          accessibilityLabel="Voltar ao texto"
        />
      )}
      {estojo.balao && !estojo.aberto && (
        <BwBalaoDaNota
          nota={estojo.balao.grifo.nota ?? ''}
          cor={estojo.balao.grifo.cor}
          toque={estojo.balao.toque}
          topo={top + theme.esp[5]}
          base={dividido ? height / 2 : height - bottom - theme.esp[5]}
          duasPaginas={duasPaginas}
          onEditar={estojo.editarDoBalao}
          onFechar={estojo.fecharBalao}
        />
      )}
      {estojo.aberto && (
        <BwLugarNoLeitor lugar={lugarDoEstojo}>
          <BwEstojo
            aberto={estojo.aberto}
            grifo={estojo.grifo}
            idioma={idioma}
            escuro={tema.escuro}
            bottom={bottom}
            onAltura={setAlturaDoEstojo}
            onFolha={estojo.abrirFolha}
            onGrifar={estojo.marcar}
            onSomarNota={estojo.somarNota}
            onEscreverNota={estojo.escreverNota}
            onApagar={estojo.apagar}
            onEntendiGuia={estojo.entendiGuia}
            onFechar={estojo.fechar}
            onDigitar={sessao.tocou}
          />
        </BwLugarNoLeitor>
      )}
      {fichaDoLivro && (
        <BwLugarNoLeitor lugar={lugarDoPainel}>
          <BwFichaDoLivro
            aba={fichaDoLivro}
            onTrocarAba={abrirFichaDoLivro}
            onFechar={fecharControles}
            obraId={obra.id}
            epub={epub}
            indice={indice}
            busca={busca}
            termo={termo}
            onTermo={mudarTermo}
            onAbrirAchado={abrirAchado}
            sumario={sumario}
            posicao={posicaoAgora}
            totalDePaginas={
              epub ? (indice ? totalDePaginas(indice.total) : null) : paginasPdf || null
            }
            onIrAPagina={irAPagina}
            onIrAoSumario={irAoSumario}
            paginaDaVolta={paginaDaVolta}
            onVoltar={voltarAoMarcador}
            onAbrirGrifo={abrirGrifo}
          />
        </BwLugarNoLeitor>
      )}
      {/* RN-03.5: a ficha datada sobre o pé do texto, até o toque em Iniciar sessão. */}
      {sessao.travado &&
        !sessao.cartao &&
        !controles &&
        !painel &&
        !fichaDoLivro &&
        achado === null &&
        !estojo.aberto && (
          <BwLugarNoLeitor lugar={lugarDaPeca}>
            <BwFichaDeInicio
              pagina={rotuloDaFicha}
              consultando={!!consulta}
              base={bottom + theme.esp[7]}
              chamado={chamado}
              onIniciar={sessao.comecar}
            />
          </BwLugarNoLeitor>
        )}
      {checar && !controles && !painel && !fichaDoLivro && (
        <BwLugarNoLeitor lugar={lugarDaPeca}>
          <BwRodapeDoChecar
            base={bottom}
            onCerto={() => router.back()}
            onCancelar={() => {
              router.back();
              tirarDaGaveta(obra.id);
            }}
          />
        </BwLugarNoLeitor>
      )}
      {/* Os ajustes ocupam a tela inteira, ou a página da direita com o aparelho aberto; cada
          controle já é a prévia do que muda no texto. */}
      {painel && (
        <BwLugarNoLeitor lugar={lugarDoPainel}>
          <BwPainelLeitura
            key={painel}
            aba={painel}
            onTrocarAba={verFicha}
            onFechar={fecharControles}
            preferencias={p}
            onMudar={mudarPreferencias}
            temperaturaAgora={temperaturaAgora}
          />
        </BwLugarNoLeitor>
      )}
      {sessao.cartao && (
        <BwCartaoDaSessao
          cartao={sessao.cartao}
          titulo={obra.titulo}
          topo={top + theme.esp[6]}
          onResponder={sessao.responder}
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  leitor: {
    flex: 1,
  },
  pagina: {
    flex: 1,
  },
  readium: {
    flex: 1,
  },
  coluna: {
    width: COLUNA_DE_UMA_PAGINA,
    alignSelf: 'center',
  },
  naDireita: { marginLeft: '50%' },
  camada: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  // Só a metade em pé do Flip meio dobrado; a de baixo tem os botões.
  sobreOTexto: { bottom: '50%', overflow: 'hidden' },
  alto: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[3],
    paddingLeft: theme.esp[5],
    paddingRight: theme.esp[3],
    paddingBottom: theme.esp[1],
    backgroundColor: theme.sup.mesa.fundo,
    boxShadow: theme.sup.mesa.sombra.erguido,
    zIndex: 1,
  },
  tituloObra: {
    ...tipo.microcopy,
    flex: 1,
    color: theme.sup.mesa.tinta,
  },
  base: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.sup.mesa.fundo,
    boxShadow: theme.sup.mesa.sombra.erguido,
  },
}));
