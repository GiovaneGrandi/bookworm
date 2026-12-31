import { HUMORES, type Humor, NOTA_MAX } from '@bookworm/core';
import { useState } from 'react';
import { Keyboard, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { horaCurta } from '../../formatar';
import { FAIXA_DA_DOBRA } from '../../janela';
import { minutosLidos, trechoLido } from '../../sessao';
import { ALVO_MINIMO, giro } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { BwBotao } from '../BwBotao';
import { useAlturaDoTeclado } from '../useAlturaDoTeclado';
import { useMetades } from '../useMetades';
import type { CartaoDaSessao } from './useSessao';

/** Da folha até a barra de gestos ou o teclado. */
const ESPACO_DO_PE = 12;

/**
 * O cartão ao encerrar (RN-03.33): como foi a leitura, em cinco carimbos de palavra, e um campo
 * a lápis. Os dois são opcionais, e Pular nunca custa nada (RN-03.33c). Com o aparelho aberto são
 * duas folhas da altura da tela: os números da sessão à esquerda e a pergunta à direita (RN-DV.14).
 * No Flip, os números ficam em cima da dobra e a pergunta embaixo (RN-DV.22).
 */
export function BwCartaoDaSessao({
  cartao,
  titulo,
  topo,
  onResponder,
}: {
  cartao: CartaoDaSessao;
  /** O livro, no alto da folha dos números. */
  titulo: string;
  topo: number;
  onResponder: (resposta: { humor: Humor | null; texto: string } | null) => void;
}) {
  const { theme } = useUnistyles();
  const { concha, meiaTela, altura } = useMetades();
  const { bottom } = useSafeAreaInsets();
  const teclado = useAlturaDoTeclado();
  const [humor, setHumor] = useState<Humor | null>(null);
  const [texto, setTexto] = useState('');
  const hora = horaCurta(new Date(cartao.sessao.encerradaEm));
  const responder = (r: { humor: Humor | null; texto: string } | null) => {
    Keyboard.dismiss();
    onResponder(r);
  };

  const trecho = trechoLido(cartao.inicio, cartao.fim);
  const linhas = [
    ...(cartao.paginas ? [{ nome: 'Páginas', valor: String(cartao.paginas) }] : []),
    ...(trecho ? [{ nome: 'Trecho', valor: trecho }] : []),
  ];

  const pergunta = (
    <>
      <Text style={estilos.titulo} accessibilityRole="header">
        Como foi a leitura?
      </Text>
      <View style={estilos.carimbos}>
        {HUMORES.map((h, i) => {
          const marcado = humor === h;
          return (
            <Pressable
              key={h}
              onPress={() => setHumor(marcado ? null : h)}
              accessibilityRole="radio"
              accessibilityState={{ checked: marcado }}
              accessibilityLabel={h}
              style={estilos.alvo}
            >
              <View
                style={[
                  estilos.carimbo,
                  marcado && estilos.carimboMarcado,
                  {
                    transform: [{ rotate: marcado ? giro.carimbo : i % 2 ? '2deg' : '-2deg' }],
                  },
                ]}
              >
                <Text
                  style={[
                    estilos.palavra,
                    { color: marcado ? theme.sup.papel.acento : theme.sup.papel.tintaFraca },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {h}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <TextInput
        value={texto}
        onChangeText={setTexto}
        maxLength={NOTA_MAX}
        multiline
        placeholder="o que ficou desta leitura…"
        placeholderTextColor={theme.sup.papel.tintaFraca}
        accessibilityLabel="Comentário da sessão, opcional"
        style={[estilos.campo, meiaTela && estilos.campoAlto]}
      />
      <View style={estilos.acoes}>
        <BwBotao rotulo="Pular" onPress={() => responder(null)} />
        <BwBotao
          rotulo="Guardar"
          variante="primario"
          estado={humor || texto.trim() ? 'repouso' : 'desabilitado'}
          onPress={() => responder({ humor, texto })}
        />
      </View>
    </>
  );

  if (meiaTela) {
    // O teclado encolhe as folhas, e a da pergunta rola: os botões nunca ficam atrás dele.
    const pe = teclado > 0 ? teclado + bottom : bottom;
    return (
      <View
        style={[
          estilos.veu,
          estilos.mesa,
          concha && estilos.empilhadas,
          { paddingTop: topo, paddingBottom: pe + ESPACO_DO_PE },
        ]}
      >
        {/* No Flip, a folha de cima termina antes da dobra; com o teclado aberto ela sai, para a
            pergunta caber no que sobra da tela. */}
        <ScrollView
          style={[
            estilos.folha,
            concha && estilos.deCima(altura / 2 - topo - FAIXA_DA_DOBRA / 2),
            concha && teclado > 0 && estilos.guardada,
          ]}
          contentContainerStyle={[estilos.miolo, concha && estilos.mioloJunto]}
        >
          <Text style={estilos.kicker}>Sessão encerrada · {hora}</Text>
          <Text style={estilos.livro} numberOfLines={3}>
            {titulo.replace(/\s+/g, ' ').trim()}
          </Text>
          <Text
            style={[estilos.tempo, concha && estilos.tempoJunto]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {minutosLidos(cartao.sessao.tempoAtivoMs)}
          </Text>
          {linhas.map((l) => (
            <View key={l.nome} accessible style={estilos.linha}>
              <Text style={estilos.nome}>{l.nome}</Text>
              <Text style={estilos.numero}>{l.valor}</Text>
            </View>
          ))}
        </ScrollView>
        <ScrollView
          style={estilos.folha}
          contentContainerStyle={[estilos.miolo, concha && estilos.mioloJunto]}
          keyboardShouldPersistTaps="handled"
        >
          {pergunta}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={estilos.veu}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[estilos.rolo, { paddingTop: topo }]}
      >
        <View style={estilos.cartao}>
          <View style={estilos.parte}>
            <Text style={estilos.kicker}>Sessão encerrada · {hora}</Text>
            <View style={estilos.numeros}>
              <View>
                <Text style={estilos.numero}>{minutosLidos(cartao.sessao.tempoAtivoMs)}</Text>
                <Text style={estilos.rotulo}>de leitura</Text>
              </View>
              {cartao.paginas !== null && cartao.paginas > 0 && (
                <View>
                  <Text style={estilos.numero}>{cartao.paginas}</Text>
                  <Text style={estilos.rotulo}>{cartao.paginas === 1 ? 'página' : 'páginas'}</Text>
                </View>
              )}
            </View>
          </View>
          <View style={estilos.parte}>{pergunta}</View>
        </View>
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  veu: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: theme.arte.veuDaSessao,
  },
  rolo: { paddingHorizontal: theme.esp[4], paddingBottom: theme.esp[8] },
  // O vão entre as folhas passa da faixa livre da dobra (FAIXA_DA_DOBRA).
  mesa: {
    flexDirection: 'row',
    gap: theme.esp[6],
    paddingHorizontal: theme.esp[4],
    backgroundColor: theme.sup.mesa.fundo,
  },
  empilhadas: { flexDirection: 'column', gap: FAIXA_DA_DOBRA },
  deCima: (altura: number) => ({ flex: 0, flexGrow: 0, flexBasis: 'auto', height: altura }),
  guardada: { display: 'none' },
  mioloJunto: { gap: theme.esp[3], padding: theme.esp[5] },
  tempoJunto: { marginVertical: theme.esp[3] },
  folha: {
    flex: 1,
    backgroundColor: theme.sup.papel.fundo,
    boxShadow: theme.sup.mesa.sombra.erguido,
  },
  miolo: { flexGrow: 1, gap: theme.esp[4], padding: theme.esp[6] },
  livro: { ...tipo.tituloCapitulo, color: theme.sup.papel.tinta },
  tempo: { ...tipo.celebracao, marginVertical: theme.esp[7], color: theme.sup.papel.tinta },
  linha: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingBottom: theme.esp[3],
    borderBottomWidth: 1,
    borderBottomColor: theme.sup.papel.borda,
  },
  nome: { ...tipo.corpo, color: theme.sup.papel.tinta },
  campoAlto: { flexGrow: 1 },
  parte: { gap: theme.esp[3] },
  cartao: {
    gap: theme.esp[3],
    padding: theme.esp[5],
    backgroundColor: theme.sup.papel.fundo,
    boxShadow: theme.sup.mesa.sombra.erguido,
    transform: [{ rotate: '0.5deg' }],
  },
  kicker: { ...tipo.kicker, color: theme.sup.papel.acento },
  numeros: { flexDirection: 'row', gap: theme.esp[6] },
  numero: { ...tipo.dadoTabular, color: theme.sup.papel.tinta },
  rotulo: { ...tipo.corpoPequeno, color: theme.sup.papel.tintaFraca },
  titulo: { ...tipo.realce, color: theme.sup.papel.tinta },
  carimbos: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.esp[2] },
  alvo: { minHeight: ALVO_MINIMO, minWidth: ALVO_MINIMO, justifyContent: 'center' },
  carimbo: {
    height: 54,
    minWidth: 54,
    paddingHorizontal: theme.esp[2],
    borderRadius: 9999,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: theme.sup.papel.borda,
    alignItems: 'center',
    justifyContent: 'center',
  },
  carimboMarcado: {
    borderStyle: 'solid',
    borderWidth: 3,
    borderColor: theme.sup.papel.acento,
    backgroundColor: theme.semantico.papel.selecionadoFundo,
  },
  palavra: { ...tipo.etiquetaManuscrita },
  campo: {
    ...tipo.notaALapis,
    minHeight: 27 * 3,
    textAlignVertical: 'top',
    color: theme.sup.papel.tinta,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.sup.papel.borda,
    paddingVertical: theme.esp[1],
  },
  acoes: { flexDirection: 'row', justifyContent: 'space-between', gap: theme.esp[3] },
}));
