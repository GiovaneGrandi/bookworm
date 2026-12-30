import { objetosNaMesa, totalDePaginas } from '@bookworm/core';
import { type Href, useFocusEffect, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  type GestureResponderEvent,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { carregarIndice, useAjustesDaMesa, usePreferencias } from '../../dados/leitura';
import { marcarAberta, pausar, removerDasLeiturasAtuais, useObras } from '../../dados/obras';
import type { Obra } from '../../dados/schema';
import { composicaoDaJanela } from '../../janela';
import {
  CAPA,
  COMPOSICOES,
  carrosselDaMesa,
  composicaoDaConcha,
  encaixarComposicao,
  encaixarNaDobra,
  mesaEmLista,
  textosDaBandeja,
  textosDaBiblioteca,
  textosDaPosicao,
  textosDoLivro,
  textosDoVizinho,
} from '../../mesa';
import { alternarLuz, mudarMesaViva, useMesaViva } from '../../mesaViva';
import { rotuloDosAjustes } from '../../sessao';
import { espelhar, giro } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { BwMenuRapido, type ItemDoMenu, type MenuRapido } from '../BwMenuRapido';
import { BwObjetoMesa } from '../BwObjetoMesa';
import { useGiroDaMesa, useTransicaoDaMesa } from '../BwTransicaoDaMesa';
import { useMetades } from '../useMetades';
import { BwBandejaDeArame } from './BwBandejaDeArame';
import { BwFeltro } from './BwFeltro';
import { BwLivroAberto } from './BwLivroAberto';
import { BwLugarReservado } from './BwLugarReservado';
import { BwLuminaria } from './BwLuminaria';
import { BwFeixe, BwPenumbra } from './BwLuzDaMesa';
import { BwMarcadorDeFita } from './BwMarcadorDeFita';
import { BwMesaEmLista, type ItemDaLista } from './BwMesaEmLista';
import { BwPlacaDeAjustes } from './BwPlacaDeAjustes';
import { BwTresLombadas } from './BwTresLombadas';
import { BwVizinhoNaBorda } from './BwVizinhoNaBorda';
import { type Direcao, useDeslizarOLivro } from './useDeslizarOLivro';

type Abertura = { menu: Omit<MenuRapido, 'x' | 'y'> };

type Props = {
  /**
   * A mesa com Importar ou os Ajustes abertos numa metade (RN-DV.13): na metade esquerda ela se
   * junta no arranjo do aparelho fechado; no Flip fica como está, com a folha por cima do livro
   * (RN-DV.20). Nos dois, continua funcionando. `fechar` pousa a folha, e
   * acontece também ao tocar no feltro.
   */
  aoLado?: { fechar: () => void };
};

/**
 * A mesa: tela inicial e único hub (RN-DV.1), na composição da Direção B v2. Cada objeto é porta
 * e mostra o estado da função (RN-DV.3). Dos livros em leitura, um fica aberto; deslizar o livro
 * para os lados troca qual, e os vizinhos aparecem ao lado dele (RN-DV.4). A janela escolhe a
 * composição (RN-DV.15), desenhada numa prancha escalada entre as áreas seguras. A ordem dos
 * objetos na árvore é a ordem de leitura do TalkBack; quem fica por cima é a `camada`.
 */
export function BwMesa({ aoLado }: Props) {
  const router = useRouter();
  const { theme } = useUnistyles();
  const { fontScale } = useWindowDimensions();
  const janela = useMetades();
  const { top, bottom } = useSafeAreaInsets();
  const { erguer, virar } = useTransicaoDaMesa();
  const { estilo: estiloDoGiro, desvirar } = useGiroDaMesa();
  const preferencias = usePreferencias();
  const ajustes = useAjustesDaMesa();
  const mesa = objetosNaMesa(useObras());
  const { escolhido, acesa } = useMesaViva();
  // A metade não tem dobra no meio: ao lado de uma folha, vale a mesa do aparelho fechado.
  const { largura, altura, concha } = janela;
  const area = aoLado && !concha ? { largura: largura / 2, altura } : janela;
  const qual = composicaoDaJanela(area);
  const c = useMemo(
    () => (qual === 'concha' ? composicaoDaConcha({ largura, altura }, top) : COMPOSICOES[qual]),
    [qual, largura, altura, top]
  );
  const prancha =
    qual === 'concha'
      ? encaixarNaDobra(area, c)
      : encaixarComposicao(area, { topo: top, baixo: bottom }, c);
  // No Flip, a folha aberta cobre o livro e as capas vizinhas.
  const livroCoberto = concha && aoLado !== undefined;
  // Nas mesas do dobrável, a luminária fica no canto da tela, e não no da composição.
  const sobra = qual === 'prancha' ? 0 : prancha.x / prancha.escala;
  const carrossel = carrosselDaMesa(mesa.livros, escolhido);
  const { atual: principal, anterior, proximo } = carrossel;
  const deslizar = useDeslizarOLivro(
    { anterior: anterior !== null, proximo: proximo !== null },
    (direcao: Direcao) => {
      const vizinho = direcao === 1 ? proximo : anterior;
      if (vizinho) mudarMesaViva({ escolhido: vizinho.id });
    },
    {
      percurso: c.percurso,
      descida: c.descida,
      fecha: c.fechaAoTrocar
        ? {
            x: (CAPA.largura * c.proximo.escala) / c.livro.largura,
            y: (CAPA.altura * c.proximo.escala) / c.livro.altura,
          }
        : null,
    }
  );
  const [menu, setMenu] = useState<MenuRapido | null>(null);
  const corDaLeitura = theme.leitura[preferencias.tema].fundo;
  const papel = theme.sup.papel.fundo;
  const meiaTela = aoLado !== undefined || janela.meiaTela;

  // Ao lado de uma folha, ir a outra tela troca a folha em vez de empilhar sobre ela.
  const ir = (destino: Href) => (aoLado ? router.replace(destino) : router.push(destino));

  useFocusEffect(desvirar);

  const totalDoPrincipal = useMemo(
    () => (principal?.formato === 'epub' ? carregarIndice(principal.id).total : null),
    [principal?.id, principal?.formato]
  );

  function continuar(o: Obra) {
    if (aoLado) {
      marcarAberta(o.id);
      ir({ pathname: '/leitor/[id]', params: { id: o.id, via: 'barra' } });
      return;
    }
    erguer(`/leitor/${o.id}`, corDaLeitura, () => {
      marcarAberta(o.id);
      router.push({ pathname: '/leitor/[id]', params: { id: o.id, erguido: '1' } });
    });
  }

  function abrirBandeja(escolher = false) {
    if (meiaTela) {
      ir({ pathname: '/bandeja', params: { via: 'mesa', ...(escolher ? { escolher: '1' } : {}) } });
      return;
    }
    erguer('/bandeja', papel, () =>
      router.push({
        pathname: '/bandeja',
        params: escolher ? { erguido: '1', escolher: '1' } : { erguido: '1' },
      })
    );
  }

  function abrirAjustes() {
    ir(meiaTela ? { pathname: '/ajustes', params: { via: 'mesa' } } : '/ajustes');
  }

  function abrirEstante(buscar = false) {
    if (aoLado) {
      ir({ pathname: '/gaveta', params: { via: 'barra', ...(buscar ? { buscar: '1' } : {}) } });
      return;
    }
    virar(() =>
      router.push({
        pathname: '/gaveta',
        params: buscar ? { erguido: 'virada', buscar: '1' } : { erguido: 'virada' },
      })
    );
  }

  const bandeja = textosDaBandeja(mesa.vazia);
  const biblioteca = textosDaBiblioteca(mesa.gaveta, c.fileira);
  const lugarDaBandeja = mesa.vazia ? c.bandejaVazia : c.bandeja;
  const registro = (rota: string) => (aoLado ? undefined : rota);
  const livro = principal ? textosDoLivro(principal, totalDoPrincipal) : null;
  const vizinhos = [
    anterior && { obra: anterior, lado: 'anterior' as const, direcao: -1 as const },
    proximo && { obra: proximo, lado: 'proximo' as const, direcao: 1 as const },
  ].flatMap((v) => (v ? [{ ...v, textos: textosDoVizinho(v.obra, v.lado) }] : []));
  const pct = (o: Obra) => `${Math.round(o.progresso * 100)}% lido`;
  const paginaDoPrincipal =
    livro?.pagina != null
      ? `p. ${livro.pagina}${totalDoPrincipal ? ` de ${totalDePaginas(totalDoPrincipal)}` : ''}`
      : null;

  // Os menus de toque longo (v2): só atalhos que já levam a algum lugar. O do livro aberto também
  // troca de livro: é o caminho de quem não arrasta, e chega ao leitor de tela como ação.
  const menuDoLivro = (o: Obra, sub: string, abrir: string): Abertura['menu'] => ({
    titulo: o.titulo.replace(/\s+/g, ' ').trim(),
    sub,
    itens: [
      { rotulo: abrir, primario: true, aoTocar: () => continuar(o) },
      ...vizinhos.map((v) => ({
        rotulo: v.textos.menu,
        aoTocar: () => deslizar.passar(v.direcao),
      })),
      { rotulo: 'Pôr em pausa', aoTocar: () => pausar(o.id) },
      { rotulo: 'Remover das leituras atuais', aoTocar: () => removerDasLeiturasAtuais(o.id) },
      { rotulo: 'Ver na estante', aoTocar: () => abrirEstante() },
    ],
  });
  const menus = {
    principal: principal
      ? menuDoLivro(
          principal,
          `${paginaDoPrincipal ?? pct(principal)} · na mesa`,
          'Continuar lendo'
        )
      : null,
    gaveta: {
      titulo: 'Biblioteca',
      sub: `${mesa.gaveta.lendo} lendo · ${mesa.gaveta.em_pausa} em pausa · ${mesa.gaveta.quero_ler} quero ler`,
      itens: [
        { rotulo: 'Abrir a estante', primario: true, aoTocar: () => abrirEstante() },
        { rotulo: 'Buscar livro', aoTocar: () => abrirEstante(true) },
      ],
    },
    bandeja: {
      titulo: 'Bandeja de entrada',
      sub: 'EPUB ou PDF sem DRM',
      itens: [{ rotulo: 'Escolher arquivo', primario: true, aoTocar: () => abrirBandeja(true) }],
    },
    luminaria: {
      titulo: 'Luminária da mesa',
      sub: acesa
        ? `luz acesa · ${preferencias.temperatura.toLocaleString('pt-BR')} K`
        : 'luz apagada',
      itens: [
        { rotulo: acesa ? 'Apagar a luz' : 'Acender a luz', primario: true, aoTocar: alternarLuz },
        ...(principal
          ? [{ rotulo: 'Ajustar a temperatura no leitor', aoTocar: () => continuar(principal) }]
          : []),
      ] as ItemDoMenu[],
    },
  } satisfies Record<string, Abertura['menu'] | null>;

  const segurar = (m: Abertura['menu']) => (e: GestureResponderEvent) =>
    setMenu({ ...m, x: e.nativeEvent.pageX, y: e.nativeEvent.pageY });
  const acoesDe = (m: Abertura['menu']) => ({
    acoes: m.itens.map((it, i) => ({ nome: `atalho${i}`, rotulo: it.rotulo })),
    onAcao: (nome: string) => m.itens[Number(nome.replace('atalho', ''))]?.aoTocar(),
  });

  if (mesaEmLista(fontScale)) {
    const itens: ItemDaLista[] = [
      ...(principal && livro
        ? [
            {
              titulo: `Continuar ${principal.titulo.replace(/\s+/g, ' ').trim()}`,
              sub: paginaDoPrincipal ?? pct(principal),
              primario: true,
              aoTocar: () => continuar(principal),
            },
          ]
        : []),
      ...mesa.livros
        .filter((o) => o.id !== principal?.id)
        .map((o) => ({ titulo: o.titulo, sub: `lendo · ${pct(o)}`, aoTocar: () => continuar(o) })),
      { titulo: 'Jardim', sub: 'em breve' },
      { titulo: 'Meu desempenho', sub: 'em breve' },
      {
        titulo: 'Biblioteca',
        sub: mesa.gaveta.total === 0 ? 'vazia' : menus.gaveta.sub,
        aoTocar: () => ir('/gaveta'),
      },
      {
        titulo: 'Pôr um livro na mesa',
        sub: 'EPUB ou PDF',
        aoTocar: () => abrirBandeja(),
      },
      { titulo: 'Ajustes', sub: 'a sessão de leitura', aoTocar: abrirAjustes },
    ];
    return (
      <View style={[estilos.mesa, aoLado && estilos.semFundo]}>
        {!aoLado && <BwFeltro acesa={false} />}
        <BwMesaEmLista data={hoje()} saudacao={saudacao()} itens={itens} />
      </View>
    );
  }

  return (
    <View style={[estilos.mesa, aoLado && estilos.semFundo]}>
      <Animated.View style={[estilos.mesa, aoLado ? estilos.semFundo : estiloDoGiro]}>
        {/* O feltro em volta dos objetos cobre a metade toda: alvo sempre maior que ALVO_MINIMO. */}
        {aoLado ? (
          <Pressable
            onPress={aoLado.fechar}
            accessibilityRole="button"
            accessibilityLabel="Fechar a folha e voltar à mesa"
            style={estilos.feltroTocavel}
          />
        ) : (
          <BwFeltro acesa={acesa} />
        )}

        <View
          pointerEvents="box-none"
          style={[
            estilos.prancha,
            {
              left: prancha.x,
              top: prancha.y,
              width: c.largura,
              height: c.altura,
              transform: [{ scale: prancha.escala }],
            },
          ]}
        >
          <BwPenumbra composicao={c} acesa={acesa} />
          <BwFeixe composicao={c} acesa={acesa} temperatura={preferencias.temperatura} />

          <View
            accessible
            accessibilityLabel={`${hojePorExtenso()}. ${saudacao()}`}
            style={[estilos.cabeca, c.cabeca]}
          >
            <Text style={estilos.slip}>{hoje()}</Text>
            {/* No Flip ela ficaria atrás da luminária; o leitor de tela continua ouvindo. */}
            {qual !== 'concha' && <Text style={estilos.saudacao}>{saudacao()}</Text>}
          </View>

          <BwObjetoMesa
            chave={registro('/ajustes')}
            etiqueta="Ajustes"
            rotuloAcessivel={rotuloDosAjustes(ajustes)}
            onAbrir={abrirAjustes}
            lugar={c.ajustes}
            camada={6}
            rotacaoEtiqueta={espelhar(giro.fita)}
          >
            <View style={[estilos.placa, { transform: [{ scale: c.ajustes.escala }] }]}>
              <BwPlacaDeAjustes ajustes={ajustes} />
            </View>
          </BwObjetoMesa>

          {vizinhos.map((v) => (
            <BwVizinhoNaBorda
              key={v.lado}
              titulo={v.obra.titulo}
              rotulo={v.textos.rotulo}
              onTrazer={() => deslizar.passar(v.direcao)}
              lugar={c[v.lado]}
              coberto={livroCoberto}
            />
          ))}

          {carrossel.total > 1 && (
            <View
              accessible
              importantForAccessibility={livroCoberto ? 'no-hide-descendants' : 'auto'}
              accessibilityLabel={textosDaPosicao(carrossel.indice, carrossel.total)}
              style={[
                estilos.marcadores,
                { left: c.livro.left, width: c.livro.largura, top: c.fitas },
              ]}
            >
              {mesa.livros.map((o, i) => (
                <BwMarcadorDeFita key={o.id} atual={i === carrossel.indice} />
              ))}
            </View>
          )}

          {principal && livro && (
            <GestureDetector gesture={deslizar.gesto}>
              <Animated.View
                importantForAccessibility={livroCoberto ? 'no-hide-descendants' : 'auto'}
                style={[
                  estilos.lugarDoLivro,
                  {
                    left: c.livro.left,
                    top: c.livro.top,
                    width: c.livro.largura,
                    height: c.livro.altura,
                  },
                  deslizar.estilo,
                ]}
              >
                <BwObjetoMesa
                  chave={registro(`/leitor/${principal.id}`)}
                  etiqueta={livro.etiqueta}
                  etiquetaEmDestaque
                  rotuloAcessivel={livro.rotulo}
                  onAbrir={() => continuar(principal)}
                  onSegurar={segurar(menus.principal as Abertura['menu'])}
                  {...acoesDe(menus.principal as Abertura['menu'])}
                  lugar={{ ...c.livro, left: 0, top: 0 }}
                  camada={10}
                  rotacaoEtiqueta={espelhar(giro.rotulo)}
                >
                  <BwLivroAberto
                    autor={principal.autor ?? 'lendo'}
                    titulo={principal.titulo}
                    folios={livro.folios}
                    escala={c.livro.escala}
                  />
                </BwObjetoMesa>
              </Animated.View>
            </GestureDetector>
          )}

          <BwLugarReservado
            etiqueta="Jardim"
            descricao="a sequência de dias de leitura"
            forma="circulo"
            lugar={c.jardim}
            camada={5}
            rotacaoEtiqueta={giro.marginalia}
          />

          <BwLugarReservado
            etiqueta="Desempenho"
            descricao="a semana e o mapa de constância"
            forma="retangulo"
            lugar={c.desempenho}
            camada={5}
            rotacaoEtiqueta={giro.marginalia}
          />

          <BwObjetoMesa
            chave={registro('/gaveta')}
            etiqueta={biblioteca.etiqueta}
            rotuloAcessivel={biblioteca.rotulo}
            onAbrir={() => abrirEstante()}
            onSegurar={segurar(menus.gaveta)}
            {...acoesDe(menus.gaveta)}
            lugar={c.biblioteca}
            camada={5}
            rotacaoEtiqueta={giro.etiqueta}
          >
            <BwTresLombadas escala={c.biblioteca.escala} justas={qual !== 'prancha'} />
          </BwObjetoMesa>

          <BwObjetoMesa
            chave={registro('/bandeja')}
            etiqueta={bandeja.etiqueta}
            etiquetaEmDestaque={mesa.vazia}
            rotuloAcessivel={bandeja.rotulo}
            onAbrir={() => abrirBandeja()}
            onSegurar={segurar(menus.bandeja)}
            {...acoesDe(menus.bandeja)}
            lugar={lugarDaBandeja}
            camada={mesa.vazia ? 10 : 7}
            rotacaoEtiqueta={giro.etiqueta}
          >
            <BwBandejaDeArame escala={lugarDaBandeja.escala} />
          </BwObjetoMesa>

          <BwLuminaria
            deslocamento={{ dx: c.luminaria.dx + sobra, dy: c.luminaria.dy }}
            acesa={acesa}
            temperatura={preferencias.temperatura}
            onAlternar={alternarLuz}
            onSegurar={segurar(menus.luminaria)}
          />
        </View>
      </Animated.View>

      <BwMenuRapido menu={menu} onFechar={() => setMenu(null)} />
    </View>
  );
}

function hoje(): string {
  const agora = new Date();
  const data = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
    .format(agora)
    .replace(/\./g, '')
    .replace(',', ' ·')
    .replace(' de ', ' ');
  const hora = `${agora.getHours()}h${String(agora.getMinutes()).padStart(2, '0')}`;
  return `${data} · ${hora}`;
}

function hojePorExtenso(): string {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date());
}

function saudacao(): string {
  const hora = new Date().getHours();
  if (hora < 5 || hora >= 18) return 'boa noite';
  return hora < 12 ? 'bom dia' : 'boa tarde';
}

const estilos = StyleSheet.create((theme) => ({
  mesa: {
    flex: 1,
    backgroundColor: theme.sup.mesa.fundo,
    overflow: 'hidden',
  },
  prancha: {
    position: 'absolute',
    transformOrigin: 'left top',
  },
  // Ao lado de uma folha, o feltro é um só para as duas metades e vem de quem abriu a folha.
  semFundo: { backgroundColor: 'transparent' },
  feltroTocavel: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  placa: { transformOrigin: 'left top' },
  cabeca: {
    position: 'absolute',
    right: 120,
    zIndex: 4,
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: theme.esp[4],
  },
  slip: {
    ...tipo.kicker,
    color: theme.sup.papelFundo.tinta,
    backgroundColor: theme.sup.papelFundo.fundo,
    paddingVertical: theme.esp[1],
    paddingHorizontal: theme.esp[3],
    transform: [{ rotate: giro.rotulo }],
    boxShadow: theme.sup.mesa.sombra.pousado,
  },
  lugarDoLivro: {
    position: 'absolute',
    zIndex: 10,
  },
  // Os marcadores dizem quantos livros estão em leitura e qual está aberto: fitinhas de pano
  // presas acima do livro, a do aberto em latão.
  marcadores: {
    position: 'absolute',
    zIndex: 4,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: theme.esp[2],
  },
  saudacao: {
    ...tipo.etiquetaManuscrita,
    color: theme.sup.mesa.tinta,
    transform: [{ rotate: giro.etiqueta }],
  },
}));
