import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { scheduleOnRN } from 'react-native-worklets';
import { BwBotao } from '../../src/componentes/BwBotao';
import { BwAbasDaFicha, PAPEL_DA_ABA } from '../../src/componentes/ficha/BwAbasDaFicha';
import { BwAbaVazia } from '../../src/componentes/ficha/BwAbaVazia';
import { BwCarta } from '../../src/componentes/ficha/BwCarta';
import { BwFrenteDaFicha } from '../../src/componentes/ficha/BwFrenteDaFicha';
import { BwIcone } from '../../src/componentes/ficha/BwIcone';
import { BwResenha } from '../../src/componentes/ficha/BwResenha';
import { BwVersoDaFicha } from '../../src/componentes/ficha/BwVersoDaFicha';
import { useFicha, useFichaDoArquivo } from '../../src/dados/ficha';
import { marcarAberta, useObra } from '../../src/dados/obras';
import type { Obra } from '../../src/dados/schema';
import { type AbaDaFicha, botaoDeLer } from '../../src/ficha';
import { textosDoLivro } from '../../src/mesa';
import { ALVO_MINIMO } from '../../src/tema/geometria';
import type { NomeSuperficie } from '../../src/tema/superficies';
import { tipo } from '../../src/tema/tipografia';

/** Quanto tempo o "Desfazer" fica à mão. */
const AVISO_MS = 7000;
const MEIA_VIRADA_MS = 150;

type Aviso = { texto: string; desfazer: () => void };

/**
 * A ficha do livro (Info, direção A "a ficha da gaveta", 12/12/2026): a ficha puxada do fichário,
 * com quatro abas. Na frente o que se sabe do livro e o que a leitora anota; no verso o que veio
 * no arquivo. Leituras e Grifos esperam o leitor ganhar essas funções. Tudo aqui é só dela.
 */
export default function Info() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const obra = useObra(id);
  return obra ? <FichaDaObra key={obra.id} obra={obra} /> : <View style={estilos.mesa} />;
}

function FichaDaObra({ obra }: { obra: Obra }) {
  const router = useRouter();
  const { theme } = useUnistyles();
  const { top, bottom } = useSafeAreaInsets();
  const [ficha, mudar] = useFicha(obra.id);
  const arquivo = useFichaDoArquivo(obra);
  const [aba, setAba] = useState<AbaDaFicha>('ficha');
  const [verso, setVerso] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const rolagem = useRef<ScrollView>(null);
  const teclado = useAlturaDoTeclado();
  const { pagina } = textosDoLivro(obra, obra.totalCaracteres);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), AVISO_MS);
    return () => clearTimeout(t);
  }, [aviso]);

  // Virar a ficha: meia volta, troca a face, e a outra metade. Com movimento reduzido, só troca.
  const reduzir = useReducedMotion();
  const angulo = useSharedValue(0);
  const estiloDaVirada = useAnimatedStyle(() => ({
    transform: [{ perspective: 900 }, { rotateY: `${angulo.value}deg` }],
  }));
  function trocarDeFace() {
    setVerso((v) => !v);
    rolagem.current?.scrollTo({ y: 0, animated: false });
    if (reduzir) return;
    angulo.value = -90;
    angulo.value = withTiming(0, { duration: MEIA_VIRADA_MS });
  }
  function virar() {
    if (reduzir) {
      trocarDeFace();
      return;
    }
    angulo.value = withTiming(90, { duration: MEIA_VIRADA_MS }, (acabou) => {
      if (acabou) scheduleOnRN(trocarDeFace);
    });
  }

  const avisar = (texto: string, desfazer: () => void) => setAviso({ texto, desfazer });
  const superficie: NomeSuperficie = aba === 'ficha' && verso ? 'papelFundo' : PAPEL_DA_ABA[aba];

  return (
    <View style={[estilos.mesa, teclado > 0 && { paddingBottom: teclado + bottom }]}>
      <View style={[estilos.topo, { paddingTop: top }]}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          style={estilos.voltar}
        >
          <BwIcone traco="voltar" cor={theme.sup.mesa.acento} />
          <Text style={estilos.voltarTexto}>Voltar</Text>
        </Pressable>
        <Text style={estilos.segredo}>só você lê isto</Text>
      </View>

      <BwAbasDaFicha
        aba={aba}
        papelDaAberta={superficie}
        onAba={(nova) => {
          Keyboard.dismiss();
          setAba(nova);
          setVerso(false);
          rolagem.current?.scrollTo({ y: 0, animated: false });
        }}
      />
      <ScrollView
        ref={rolagem}
        style={estilos.vao}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={estilos.trilho}
      >
        <Animated.View style={[estilos.cartao(superficie), estiloDaVirada]}>
          {aba === 'ficha' && (
            <>
              {verso ? (
                <BwVersoDaFicha obra={obra} arquivo={arquivo} />
              ) : (
                <BwFrenteDaFicha
                  obra={obra}
                  ficha={ficha}
                  onMudar={mudar}
                  onAviso={avisar}
                  onAbrirFicha={(id) => router.push(`/info/${id}`)}
                />
              )}
              <View style={estilos.peDaFicha}>
                <View style={estilos.furo} />
                <Pressable onPress={virar} accessibilityRole="button" style={estilos.virar}>
                  <BwIcone traco="virar" cor={theme.sup.papel.acento} />
                  <Text style={estilos.virarTexto}>
                    {verso ? 'Voltar à frente' : 'Ver o verso'}
                  </Text>
                </Pressable>
              </View>
            </>
          )}
          {(aba === 'leituras' || aba === 'grifos') && (
            <BwAbaVazia qual={aba} superficie={superficie} />
          )}
          {aba === 'impressoes' && (
            <>
              <BwCarta obra={obra} ficha={ficha} onMudar={mudar} onAviso={avisar} />
              <View style={estilos.divisa} />
              <BwResenha
                ficha={ficha}
                pagina={obra.progresso > 0 ? pagina : null}
                onMudar={mudar}
              />
            </>
          )}
        </Animated.View>
      </ScrollView>

      {aviso && (
        <Animated.View
          entering={FadeInDown.duration(200)}
          accessibilityLiveRegion="polite"
          style={[estilos.aviso, { bottom: bottom + 99 }]}
        >
          <Text style={estilos.avisoTexto}>{aviso.texto}</Text>
          <Pressable
            onPress={() => {
              aviso.desfazer();
              setAviso(null);
            }}
            accessibilityRole="button"
            style={estilos.desfazer}
          >
            <Text style={estilos.desfazerTexto}>Desfazer</Text>
          </Pressable>
        </Animated.View>
      )}

      {teclado === 0 && (
        <View style={[estilos.pe, { paddingBottom: bottom + theme.esp[4] }]}>
          <BwBotao
            rotulo={botaoDeLer(obra.estado, obra.progresso, pagina)}
            onPress={() => {
              marcarAberta(obra.id);
              router.push(`/leitor/${obra.id}`);
            }}
          />
        </View>
      )}
    </View>
  );
}

/**
 * A altura do teclado, zero com ele fechado. Com ele aberto, a madeira do rodapé sai de cena e a
 * tela encolhe. Feito à mão porque o KeyboardAvoidingView, com a tela de ponta a ponta, deixa uma
 * sobra embaixo depois que o teclado fecha.
 */
function useAlturaDoTeclado(): number {
  const [altura, setAltura] = useState(0);
  useEffect(() => {
    const abre = Keyboard.addListener('keyboardDidShow', (e) => setAltura(e.endCoordinates.height));
    const fecha = Keyboard.addListener('keyboardDidHide', () => setAltura(0));
    return () => {
      abre.remove();
      fecha.remove();
    };
  }, []);
  return altura;
}

const estilos = StyleSheet.create((theme) => ({
  mesa: { flex: 1, backgroundColor: theme.sup.mesa.fundo },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.esp[5],
    paddingBottom: theme.esp[2],
  },
  voltar: {
    minHeight: ALVO_MINIMO,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[3],
    paddingRight: theme.esp[5],
  },
  voltarTexto: { ...tipo.kickerAbertura, color: theme.sup.mesa.tinta },
  segredo: { ...tipo.marginalia, color: theme.sup.mesa.tinta },
  vao: { flex: 1 },
  trilho: { paddingHorizontal: theme.esp[5], paddingBottom: theme.esp[7] },
  cartao: (s: NomeSuperficie) => ({
    paddingTop: theme.esp[6],
    paddingHorizontal: theme.esp[5],
    paddingBottom: theme.esp[5],
    backgroundColor: theme.sup[s].fundo,
  }),
  divisa: {
    height: 2,
    marginVertical: theme.esp[6],
    backgroundColor: theme.sup.papelFundo.acento,
  },
  peDaFicha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: theme.esp[5],
  },
  furo: {
    width: 18,
    height: 18,
    marginLeft: theme.esp[6],
    borderRadius: 9,
    backgroundColor: theme.arte.ficha.furo,
  },
  virar: {
    minHeight: ALVO_MINIMO,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[3],
    paddingHorizontal: theme.esp[5],
    backgroundColor: theme.sup.papelFundo.fundo,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: theme.sup.papelFundo.borda,
  },
  virarTexto: {
    ...tipo.corpo,
    fontFamily: tipo.dadoTabular.fontFamily,
    color: theme.sup.papel.tinta,
  },
  pe: {
    paddingTop: theme.esp[4],
    paddingHorizontal: theme.esp[8],
    backgroundColor: theme.arte.fichario.caixa,
    borderTopWidth: 3,
    borderTopColor: theme.arte.fichario.latao,
  },
  aviso: {
    position: 'absolute',
    left: 18,
    right: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: theme.esp[5],
    backgroundColor: theme.arte.ficha.campo,
    borderBottomWidth: 3,
    borderBottomColor: theme.sup.papel.borda,
    boxShadow: theme.sup.mesa.sombra.erguido,
  },
  avisoTexto: { ...tipo.corpo, flex: 1, color: theme.sup.papel.tinta },
  desfazer: {
    minHeight: 54,
    justifyContent: 'center',
    paddingHorizontal: theme.esp[5],
  },
  desfazerTexto: {
    ...tipo.corpo,
    fontFamily: tipo.dadoTabular.fontFamily,
    color: theme.sup.papel.acento,
  },
}));
