import {
  type CorDeGrifo,
  capituloAtual,
  type ItemDoSumario,
  lerPaginaDigitada,
  paginaCanonica,
  paginaDoLugar,
  posicaoEmCaracteres,
  type RecursoIndice,
  trechoDoAchado,
} from '@bookworm/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Image, Keyboard, Pressable, Text, TextInput, View } from 'react-native';
import type { SearchResult } from 'react-native-readium';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import type { BuscaNoLivro } from '../../buscaNoLivro';
import { useGrifos } from '../../dados/grifos';
import { lerLocator } from '../../dados/leitura';
import type { Destaque } from '../../dados/schema';
import {
  ABAS_DO_INDICE,
  type AbaDoIndice,
  buscaValida,
  contagemDaBusca,
  OPCOES_DA_BUSCA,
  ondeFica,
} from '../../indiceDoLivro';
import { ALVO_MINIMO } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { LUPA } from '../BwIconesDoLeitor';
import { BwAbasRecortadas } from '../ficha/BwAbasDaFicha';
import { BwAbaVazia } from '../ficha/BwAbaVazia';
import { iconeEmImagem } from '../iconeEmImagem';

/** Quanto esperar a leitora parar de digitar antes de procurar. */
const ESPERA_DA_DIGITACAO_MS = 400;
const CORES: readonly CorDeGrifo[] = ['ambar', 'oliva', 'tinta', 'carmim'];
const NOME_DA_COR: Record<CorDeGrifo, string> = {
  ambar: 'âmbar',
  oliva: 'oliva',
  tinta: 'azul',
  carmim: 'carmim',
};

type Indice = { recursos: RecursoIndice[]; total: number };

export type PropsDaFicha = {
  aba: AbaDoIndice;
  onTrocarAba: (aba: AbaDoIndice) => void;
  onFechar: () => void;
  obraId: string;
  /** Só o EPUB tem texto para procurar e índice de caracteres; o PDF entra como fotocópia (Q5). */
  epub: boolean;
  indice: Indice | null;
  busca: BuscaNoLivro;
  termo: string;
  onTermo: (termo: string) => void;
  onAbrirAchado: (indice: number) => void;
  sumario: ItemDoSumario[];
  /** Onde ela está agora, em caracteres (EPUB). */
  posicao: number | null;
  totalDePaginas: number | null;
  onIrAPagina: (pagina: number) => void;
  onIrAoSumario: (item: ItemDoSumario) => void;
  onComeco: () => void;
  /** Numa consulta, a página em que ela lia antes do salto. */
  paginaDaVolta: number | null;
  onVoltar: () => void;
  onAbrirGrifo: (grifo: Destaque) => void;
};

/**
 * A ficha do livro (LEI-13): a lupa do cabeçalho abre, em tela cheia sobre a mesa, uma ficha de
 * gaveta com três abas recortadas, Buscar, Sumário e Grifos.
 */
export function BwFichaDoLivro(props: PropsDaFicha) {
  const { top, bottom } = useSafeAreaInsets();
  const { aba, onTrocarAba, onFechar } = props;
  return (
    <View
      style={[estilos.tela, { paddingTop: top, paddingBottom: bottom }]}
      accessibilityViewIsModal
    >
      <View style={estilos.topo}>
        <Text style={estilos.topoTitulo}>Neste livro</Text>
        <Pressable
          onPress={onFechar}
          accessibilityRole="button"
          accessibilityLabel="Voltar ao texto"
          style={({ pressed }) => [estilos.fechar, pressed && estilos.pressionado]}
        >
          <Text style={estilos.fecharTexto}>×</Text>
        </Pressable>
      </View>
      <BwAbasRecortadas
        abas={ABAS_DO_INDICE}
        aba={aba}
        papelDaAberta="papel"
        onAba={(nova) => {
          Keyboard.dismiss();
          onTrocarAba(nova);
        }}
      />
      <View style={estilos.ficha}>
        {aba === 'buscar' && <Buscar {...props} />}
        {aba === 'sumario' && <Sumario {...props} />}
        {aba === 'grifos' && <Grifos {...props} />}
      </View>
    </View>
  );
}

/**
 * O capítulo de um ponto do livro, pelo sumário. Sem sumário, o título que o arquivo traz; com um
 * sumário que não localiza o ponto (capítulos por âncora num arquivo só), nenhum: o título do
 * arquivo, ali, costuma ser o do livro inteiro.
 */
function capituloDe(
  sumario: ItemDoSumario[],
  indice: Indice | null,
  href: string,
  progression: number | undefined,
  tituloDoArquivo: string | undefined
): string | undefined {
  const posicao = indice ? posicaoEmCaracteres(indice, href, progression ?? 0) : null;
  if (sumario.length === 0) return tituloDoArquivo;
  return sumario[capituloAtual(sumario, posicao)]?.titulo;
}

function Buscar({ epub, indice, busca, termo, onTermo, onAbrirAchado, sumario }: PropsDaFicha) {
  const { theme } = useUnistyles();
  const lupa = iconeEmImagem(LUPA, theme.sup.papel.acento, 18);
  // Procura quando ela para de digitar; reabrir a ficha com o mesmo termo não procura de novo.
  const { procurar, limpar, termo: query } = busca;
  useEffect(() => {
    if (!epub) return undefined;
    const t = termo.trim();
    if (t === query) return undefined;
    const espera = setTimeout(() => {
      if (buscaValida(t)) procurar(t, OPCOES_DA_BUSCA);
      else limpar();
    }, ESPERA_DA_DIGITACAO_MS);
    return () => clearTimeout(espera);
  }, [epub, termo, query, procurar, limpar]);

  if (!epub) return <SemTexto />;
  const achados = busca.achados;
  const contagem = contagemDaBusca({
    termo,
    achados: achados.length,
    buscando: busca.buscando || (buscaValida(termo) && termo.trim() !== query),
  });
  return (
    <>
      <View style={estilos.cabecaDaBusca}>
        <View style={estilos.campo}>
          {lupa && <Image source={{ uri: lupa }} style={estilos.lupa} fadeDuration={0} />}
          <TextInput
            value={termo}
            onChangeText={onTermo}
            onSubmitEditing={() => buscaValida(termo) && procurar(termo, OPCOES_DA_BUSCA)}
            autoFocus={termo === ''}
            returnKeyType="search"
            placeholder="uma palavra, uma frase…"
            placeholderTextColor={theme.sup.papel.tintaFraca}
            accessibilityLabel="Procurar no livro"
            style={estilos.entrada}
          />
        </View>
        <Text style={estilos.contagem} accessibilityLiveRegion="polite">
          {contagem}
        </Text>
      </View>
      <FlatList
        data={achados}
        keyExtractor={(_, i) => String(i)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={estilos.lista}
        renderItem={({ item, index }) => (
          <Achado
            achado={item}
            indice={indice}
            sumario={sumario}
            onPress={() => onAbrirAchado(index)}
          />
        )}
        ListEmptyComponent={contagem === '0 ocorrências' ? <NadaEncontrado termo={termo} /> : null}
      />
    </>
  );
}

function Achado({
  achado,
  indice,
  sumario,
  onPress,
}: {
  achado: SearchResult;
  indice: Indice | null;
  sumario: ItemDoSumario[];
  onPress: () => void;
}) {
  const { locator } = achado;
  const pagina = indice
    ? paginaDoLugar(indice, locator.href, locator.locations?.progression)
    : null;
  const capitulo = capituloDe(
    sumario,
    indice,
    locator.href,
    locator.locations?.progression,
    locator.title
  );
  const onde = ondeFica(capitulo, pagina);
  const t = trechoDoAchado(achado);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t.antes}${t.achado}${t.depois}. ${onde}`}
      style={({ pressed }) => [estilos.linha, pressed && estilos.pressionadoNoPapel]}
    >
      <Text style={estilos.onde}>{onde}</Text>
      <Text style={estilos.trecho}>
        {t.antes}
        <Text style={estilos.achado}>{t.achado}</Text>
        {t.depois}
      </Text>
    </Pressable>
  );
}

function NadaEncontrado({ termo }: { termo: string }) {
  const { theme } = useUnistyles();
  const lupa = iconeEmImagem(LUPA, theme.sup.papel.tintaFraca, 54);
  const varias = termo.trim().includes(' ');
  return (
    <View style={estilos.vazio}>
      {lupa && <Image source={{ uri: lupa }} style={estilos.lupaGrande} fadeDuration={0} />}
      <Text style={estilos.vazioTexto}>“{termo.trim()}” não aparece neste livro.</Text>
      {varias && <Text style={estilos.vazioLapis}>tente uma palavra só</Text>}
    </View>
  );
}

function SemTexto() {
  return (
    <View style={[estilos.vazio, estilos.cianotipo]}>
      <Text style={[estilos.vazioTexto, estilos.cianotipoTinta]}>
        Este PDF entra como fotocópia: as páginas são imagem, e não há texto para procurar.
      </Text>
      <Text style={[estilos.trecho, estilos.cianotipoTinta]}>
        No Sumário dá para ir a qualquer página, ou voltar ao começo.
      </Text>
    </View>
  );
}

function Sumario({
  sumario,
  posicao,
  totalDePaginas,
  onIrAPagina,
  onIrAoSumario,
  onComeco,
  paginaDaVolta,
  onVoltar,
}: PropsDaFicha) {
  const { theme } = useUnistyles();
  const [digitada, setDigitada] = useState('');
  const pagina = totalDePaginas ? lerPaginaDigitada(digitada, totalDePaginas) : null;
  const atual = capituloAtual(sumario, posicao);
  const lista = useRef<FlatList<ItemDoSumario>>(null);
  const jaRolou = useRef(false);
  return (
    <>
      <View style={estilos.cabecaDoSumario}>
        <View style={estilos.irLinha}>
          <View style={estilos.irCampo}>
            <Text style={estilos.rotulo}>Ir à página</Text>
            <View style={estilos.irNumero}>
              <TextInput
                value={digitada}
                onChangeText={setDigitada}
                onSubmitEditing={() => pagina && onIrAPagina(pagina)}
                keyboardType="number-pad"
                returnKeyType="go"
                placeholder={posicao !== null ? String(paginaCanonica(posicao)) : '1'}
                placeholderTextColor={theme.sup.papel.tintaFraca}
                accessibilityLabel={`Ir à página, de 1 a ${totalDePaginas ?? '?'}`}
                maxLength={5}
                style={estilos.entradaNumero}
              />
              {totalDePaginas !== null && <Text style={estilos.deTotal}>de {totalDePaginas}</Text>}
            </View>
          </View>
          <Pressable
            onPress={() => pagina && onIrAPagina(pagina)}
            disabled={!pagina}
            accessibilityRole="button"
            accessibilityLabel={pagina ? `Ir à página ${pagina}` : 'Ir à página'}
            accessibilityState={{ disabled: !pagina }}
            style={({ pressed }) => [
              estilos.ir(!!pagina),
              pressed && { transform: [{ translateY: 2 }] },
            ]}
          >
            <Text style={estilos.irTexto(!!pagina)}>Ir</Text>
          </Pressable>
        </View>
        <View style={estilos.atalhos}>
          <Atalho rotulo="Do começo" onPress={onComeco} />
          {paginaDaVolta !== null && (
            <Atalho rotulo={`Onde eu lia · p. ${paginaDaVolta}`} onPress={onVoltar} />
          )}
        </View>
      </View>
      <FlatList
        ref={lista}
        data={sumario}
        keyExtractor={(item, i) => `${i}${item.href}`}
        contentContainerStyle={estilos.lista}
        onContentSizeChange={() => {
          // Abre com o capítulo atual à vista, uma vez só, quando os itens já têm altura.
          if (jaRolou.current || atual <= 2) return;
          jaRolou.current = true;
          lista.current?.scrollToIndex({ index: atual, viewPosition: 0.3 });
        }}
        // Sumário é curto: medido inteiro de saída, o capítulo atual tem onde rolar.
        initialNumToRender={Math.min(sumario.length, 80)}
        onScrollToIndexFailed={({ index, averageItemLength }) => {
          lista.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
          setTimeout(
            () => lista.current?.scrollToIndex({ index, viewPosition: 0.3, animated: false }),
            60
          );
        }}
        renderItem={({ item, index }) => (
          <Pressable
            onPress={() => onIrAoSumario(item)}
            accessibilityRole="button"
            accessibilityLabel={`${item.titulo}${item.pagina ? `, página ${item.pagina}` : ''}${index === atual ? ', você está aqui' : ''}`}
            style={({ pressed }) => [
              estilos.capitulo(item.nivel),
              index === atual && estilos.aqui,
              pressed && estilos.pressionadoNoPapel,
            ]}
          >
            <Text style={estilos.capituloTitulo} numberOfLines={2}>
              {item.titulo}
            </Text>
            <View style={estilos.pontilhado} />
            {item.pagina !== null && <Text style={estilos.capituloPagina}>{item.pagina}</Text>}
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={[estilos.vazioTexto, estilos.semSumario]}>Este livro não traz sumário.</Text>
        }
      />
    </>
  );
}

function Atalho({ rotulo, onPress }: { rotulo: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [estilos.atalho, pressed && estilos.pressionadoNoPapel]}
    >
      <Text style={estilos.atalhoTexto} numberOfLines={1}>
        {rotulo}
      </Text>
    </Pressable>
  );
}

function Grifos({ obraId, indice, sumario, onAbrirGrifo }: PropsDaFicha) {
  const { theme } = useUnistyles();
  const grifos = useGrifos(obraId);
  const [cor, setCor] = useState<CorDeGrifo | null>(null);
  const emOrdem = useMemo(
    () =>
      grifos
        .map((g) => {
          const l = lerLocator(g.locator);
          const posicao =
            l && indice ? posicaoEmCaracteres(indice, l.href, l.locations?.progression ?? 0) : null;
          return {
            grifo: g,
            titulo: l
              ? capituloDe(sumario, indice, l.href, l.locations?.progression, l.title)
              : undefined,
            pagina: posicao === null ? null : paginaCanonica(posicao),
            posicao,
          };
        })
        .sort((a, b) => (a.posicao ?? 0) - (b.posicao ?? 0)),
    [grifos, indice, sumario]
  );
  const coresUsadas = CORES.filter((c) => grifos.some((g) => g.cor === c));
  // Uma cor que sumiu (o último grifo dela apagado) não pode deixar a lista vazia.
  const filtro = cor && coresUsadas.includes(cor) ? cor : null;
  const vistos = emOrdem.filter((g) => !filtro || g.grifo.cor === filtro);

  if (grifos.length === 0) {
    return (
      <View style={[estilos.lista, estilos.listaVazia]}>
        <BwAbaVazia qual="grifos" superficie="papel" />
      </View>
    );
  }
  return (
    <>
      {coresUsadas.length > 1 && (
        <View style={estilos.filtros}>
          <Pressable
            onPress={() => setCor(null)}
            accessibilityRole="button"
            accessibilityState={{ selected: filtro === null }}
            style={estilos.filtro(filtro === null)}
          >
            <Text style={estilos.filtroTexto}>Todas</Text>
          </Pressable>
          {coresUsadas.map((c) => (
            <Pressable
              key={c}
              onPress={() => setCor(c)}
              accessibilityRole="button"
              accessibilityLabel={`Só os grifos ${NOME_DA_COR[c]}`}
              accessibilityState={{ selected: filtro === c }}
              style={estilos.filtro(filtro === c)}
            >
              <View style={[estilos.ponto, { backgroundColor: theme.grifo[c] }]} />
            </Pressable>
          ))}
        </View>
      )}
      <FlatList
        data={vistos}
        keyExtractor={(g) => g.grifo.id}
        contentContainerStyle={estilos.lista}
        ListHeaderComponent={
          <Text style={estilos.contagem}>
            {vistos.length === 1 ? '1 grifo' : `${vistos.length} grifos`} · na ordem do livro
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => onAbrirGrifo(item.grifo)}
            accessibilityRole="button"
            accessibilityLabel={`${item.grifo.trecho}${item.grifo.nota ? `. Nota: ${item.grifo.nota}` : ''}. ${ondeFica(item.titulo, item.pagina)}`}
            style={({ pressed }) => [estilos.linha, pressed && estilos.pressionadoNoPapel]}
          >
            <Text style={estilos.onde}>{ondeFica(item.titulo, item.pagina)}</Text>
            <Text style={estilos.citacao}>
              <Text style={{ backgroundColor: theme.grifo[item.grifo.cor] }}>
                {item.grifo.trecho}
              </Text>
            </Text>
            {!!item.grifo.nota && <Text style={estilos.nota}>{item.grifo.nota}</Text>}
          </Pressable>
        )}
      />
    </>
  );
}

const estilos = StyleSheet.create((theme) => ({
  pressionado: { opacity: 0.75 },
  pressionadoNoPapel: { backgroundColor: theme.semantico.papel.selecionadoFundo },
  tela: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: theme.sup.mesa.fundo,
  },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: theme.esp[5],
    paddingRight: theme.esp[3],
    paddingVertical: theme.esp[2],
  },
  topoTitulo: { ...tipo.kickerAbertura, color: theme.sup.mesa.tinta },
  fechar: { minHeight: ALVO_MINIMO, justifyContent: 'center', paddingHorizontal: theme.esp[3] },
  fecharTexto: { ...tipo.marginalia, fontSize: 36, lineHeight: 36, color: theme.sup.mesa.acento },
  ficha: {
    flex: 1,
    marginHorizontal: theme.esp[3],
    marginBottom: theme.esp[5],
    backgroundColor: theme.sup.papel.fundo,
    boxShadow: theme.sup.papel.sombra.flutuante,
  },
  rotulo: { ...tipo.kickerAbertura, color: theme.sup.papel.tinta },
  cabecaDaBusca: {
    paddingHorizontal: theme.esp[5],
    paddingTop: theme.esp[5],
    paddingBottom: theme.esp[2],
    gap: theme.esp[1],
  },
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[2],
    borderBottomWidth: 1.5,
    borderBottomColor: theme.sup.papel.tintaFraca,
  },
  lupa: { width: 18, height: 18 },
  lupaGrande: { width: 54, height: 54 },
  entrada: {
    ...tipo.traducao,
    flex: 1,
    minHeight: ALVO_MINIMO,
    paddingVertical: theme.esp[2],
    color: theme.sup.papel.tinta,
  },
  contagem: {
    ...tipo.kicker,
    color: theme.sup.papel.acento,
    paddingTop: theme.esp[2],
  },
  lista: { paddingHorizontal: theme.esp[5], paddingBottom: theme.esp[5] },
  listaVazia: { paddingTop: theme.esp[6] },
  linha: {
    paddingVertical: theme.esp[3],
    borderBottomWidth: 1,
    borderBottomColor: theme.sup.papel.borda,
    minHeight: ALVO_MINIMO,
    gap: theme.esp[1],
  },
  onde: { ...tipo.kicker, color: theme.sup.papel.tinta },
  trecho: { ...tipo.corpo, color: theme.sup.papel.tintaFraca },
  achado: { color: theme.sup.papel.tinta, backgroundColor: theme.grifo.ambar },
  citacao: { ...tipo.cartaEditorial, color: theme.sup.papel.tinta },
  nota: { ...tipo.notaALapis, color: theme.sup.papel.tintaFraca },
  vazio: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.esp[4],
    paddingVertical: theme.esp[7],
    paddingHorizontal: theme.esp[5],
  },
  vazioTexto: { ...tipo.microcopy, color: theme.sup.papel.tintaFraca, textAlign: 'center' },
  vazioLapis: {
    ...tipo.notaALapis,
    color: theme.sup.papel.tintaFraca,
    transform: [{ rotate: '-1.6deg' }],
  },
  cianotipo: { backgroundColor: theme.sup.cianotipo.fundo },
  cianotipoTinta: { color: theme.sup.cianotipo.tinta, textAlign: 'center' },
  cabecaDoSumario: {
    padding: theme.esp[5],
    gap: theme.esp[4],
    borderBottomWidth: 1,
    borderBottomColor: theme.sup.papel.borda,
  },
  irLinha: { flexDirection: 'row', alignItems: 'flex-end', gap: theme.esp[4] },
  irCampo: { flex: 1, gap: theme.esp[1] },
  irNumero: { flexDirection: 'row', alignItems: 'baseline', gap: theme.esp[3] },
  entradaNumero: {
    ...tipo.dadoTabular,
    width: 81,
    minHeight: ALVO_MINIMO,
    textAlign: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: theme.sup.papel.tintaFraca,
    color: theme.sup.papel.tinta,
  },
  deTotal: { ...tipo.microcopy, color: theme.sup.papel.tintaFraca },
  ir: (ativo: boolean) => ({
    minHeight: ALVO_MINIMO,
    paddingHorizontal: theme.esp[5],
    justifyContent: 'center',
    backgroundColor: ativo ? theme.semantico.papel.acaoPrimaria : 'transparent',
    borderBottomWidth: ativo ? 3 : 0,
    borderBottomColor: theme.arte.ficha.lacreBorda,
    borderWidth: ativo ? 0 : 1,
    borderColor: theme.sup.papel.borda,
  }),
  irTexto: (ativo: boolean) => ({
    ...tipo.kickerAbertura,
    color: ativo ? theme.semantico.papel.acaoPrimariaTinta : theme.sup.papel.tintaFraca,
  }),
  atalhos: { flexDirection: 'row', gap: theme.esp[3] },
  atalho: {
    flex: 1,
    minHeight: ALVO_MINIMO,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.esp[2],
    borderWidth: 1,
    borderColor: theme.sup.papel.borda,
  },
  atalhoTexto: { ...tipo.kicker, color: theme.sup.papel.tinta },
  capitulo: (nivel: number) => ({
    flexDirection: 'row',
    alignItems: 'flex-end',
    minHeight: ALVO_MINIMO,
    paddingVertical: theme.esp[1],
    paddingLeft: [theme.esp[3], theme.esp[6], theme.esp[7], theme.esp[8]][Math.min(nivel, 3)],
    paddingRight: theme.esp[3],
    marginHorizontal: -theme.esp[3],
  }),
  aqui: {
    backgroundColor: theme.semantico.papel.selecionadoFundo,
    borderWidth: 1,
    borderColor: theme.semantico.papel.selecionadoBorda,
  },
  capituloTitulo: { ...tipo.corpo, color: theme.sup.papel.tinta, flexShrink: 1 },
  pontilhado: {
    flex: 1,
    minWidth: theme.esp[3],
    marginHorizontal: theme.esp[1],
    marginBottom: theme.esp[2],
    borderBottomWidth: 1.5,
    borderStyle: 'dotted',
    borderBottomColor: theme.sup.papel.borda,
  },
  capituloPagina: {
    ...tipo.corpo,
    fontVariant: ['tabular-nums'],
    color: theme.sup.papel.tinta,
  },
  semSumario: { paddingVertical: theme.esp[6] },
  filtros: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[2],
    paddingHorizontal: theme.esp[5],
    paddingVertical: theme.esp[4],
    borderBottomWidth: 1,
    borderBottomColor: theme.sup.papel.borda,
  },
  filtro: (ligado: boolean) => ({
    minHeight: ALVO_MINIMO,
    minWidth: ALVO_MINIMO,
    paddingHorizontal: theme.esp[3],
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ligado ? theme.semantico.papel.selecionadoFundo : 'transparent',
    borderWidth: 1,
    borderColor: ligado ? theme.semantico.papel.selecionadoBorda : theme.sup.papel.borda,
  }),
  filtroTexto: { ...tipo.kicker, color: theme.sup.papel.tinta },
  ponto: { width: 18, height: 18, borderRadius: 9999 },
}));
