import { CORES_DE_GRIFO, type CorDeGrifo, umaPalavraSo } from '@bookworm/core';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { podeTraduzir } from '../../../modules/leitor-nativo/src';
import type { Destaque } from '../../dados/schema';
import { type EstojoAberto, type FolhaDoEstojo, NOME_DO_MARCADOR } from '../../estojo';
import { ALVO_MINIMO } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { BwIcone } from '../ficha/BwIcone';
import { useAlturaDoTeclado } from '../useAlturaDoTeclado';
import { BotaoFechar } from './BwFolhaDoEstojo';
import { CANETA, DesenhoDaFerramenta, type Ferramenta, MarcaTexto } from './desenhos';
import { FolhaDicionario } from './FolhaDicionario';
import { FolhaGuia } from './FolhaGuia';
import { FolhaNota } from './FolhaNota';
import { FolhaTraducao } from './FolhaTraducao';

/** De quanto abaixo do pé da tela o estojo começa a subir. */
const ALTURA_DA_SUBIDA = 180;

type Props = {
  aberto: EstojoAberto;
  /** O grifo tocado, quando o estojo abriu por ele. */
  grifo?: Destaque;
  idioma: string;
  escuro: boolean;
  bottom: number;
  /** Quanto o estojo cobre do pé da tela, a cada folha (e com o teclado). */
  onAltura: (altura: number) => void;
  onFolha: (folha: FolhaDoEstojo) => void;
  onGrifar: (cor: CorDeGrifo) => void;
  onSomarNota: (nota: string) => void;
  onEscreverNota: (nota: string) => void;
  onApagar: () => void;
  onEntendiGuia: () => void;
  onFechar: () => void;
  /** Cada tecla na nota: escrever é estar lendo (RN-03.10). */
  onDigitar?: () => void;
};

/**
 * O estojo (variante A, 12/12/2026): sobe do pé da página com o trecho que a leitora segurou.
 * Quatro marca-textos e três ferramentas; cada ferramenta tira uma folha de papel de dentro dele.
 */
export function BwEstojo(props: Props) {
  const { aberto, grifo, idioma, escuro, bottom, onFolha, onFechar } = props;
  const teclado = useAlturaDoTeclado();
  const reduzir = useReducedMotion();
  // Sobe à mão, e não com `entering`: a folha cresce quando o verbete chega, e a animação de
  // entrada, presa à altura do começo, a deixava cortada embaixo.
  const sobe = useSharedValue(reduzir ? 0 : 1);
  useEffect(() => {
    sobe.value = withTiming(0, { duration: 220 });
  }, [sobe]);
  const subindo = useAnimatedStyle(() => ({
    transform: [{ translateY: sobe.value * ALTURA_DA_SUBIDA }],
  }));
  const superficie = escuro ? 'carvao' : 'papel';

  return (
    <Animated.View
      onLayout={(e) =>
        props.onAltura(e.nativeEvent.layout.height + (teclado > 0 ? teclado + bottom : 0))
      }
      style={[
        estilos.estojo,
        subindo,
        { bottom: teclado > 0 ? teclado + bottom : 0, paddingBottom: teclado > 0 ? 0 : bottom },
      ]}
    >
      {aberto.folha === 'menu' && <Menu {...props} />}
      {aberto.folha === 'guia' && (
        <FolhaGuia superficie={superficie} onEntendi={props.onEntendiGuia} />
      )}
      {aberto.folha === 'dicionario' && (
        <FolhaDicionario
          trecho={aberto.trecho}
          idioma={idioma}
          superficie={superficie}
          onFechar={onFechar}
          onGuardar={props.onSomarNota}
          onAnotar={() => onFolha('nota')}
        />
      )}
      {aberto.folha === 'traducao' && (
        <FolhaTraducao
          trecho={aberto.trecho}
          origem={idioma}
          superficie={superficie}
          onFechar={onFechar}
          onGuardar={props.onSomarNota}
        />
      )}
      {aberto.folha === 'nota' && (
        <FolhaNota
          nota={grifo?.nota ?? null}
          superficie={superficie}
          onFechar={onFechar}
          onGuardar={props.onEscreverNota}
          onDigitar={props.onDigitar}
          onApagar={grifo ? props.onApagar : undefined}
        />
      )}
    </Animated.View>
  );
}

function Menu({ aberto, grifo, onFolha, onGrifar, onApagar, onFechar }: Props) {
  const { theme } = useUnistyles();
  const { creme } = theme.arte.estojo;
  return (
    <View accessibilityRole="toolbar" accessibilityLabel="Estojo">
      <View style={estilos.cabeca}>
        <Text style={estilos.trecho} numberOfLines={1}>
          “{aberto.trecho.replace(/\s+/g, ' ')}”
        </Text>
        {grifo && (
          <Pressable onPress={onApagar} accessibilityRole="button" style={estilos.apagar}>
            <BwIcone traco="borracha" cor={creme} />
            <Text style={estilos.rotulo}>Apagar</Text>
          </Pressable>
        )}
        <BotaoFechar cor={creme} onPress={onFechar} />
      </View>
      <View style={estilos.conteudo}>
        <View style={estilos.canetas}>
          {CORES_DE_GRIFO.map((cor) => {
            const emUso = grifo?.cor === cor;
            return (
              <Pressable
                key={cor}
                onPress={() => onGrifar(cor)}
                accessibilityRole="button"
                accessibilityLabel={`Grifar de ${NOME_DO_MARCADOR[cor]}`}
                accessibilityState={{ selected: emUso }}
                style={({ pressed }) => [
                  estilos.caneta,
                  (emUso || pressed) && estilos.canetaErguida,
                ]}
              >
                <MarcaTexto cor={theme.grifo[cor]} />
              </Pressable>
            );
          })}
        </View>
        <View style={estilos.ferramentas}>
          <Botao
            desenho="lapis"
            rotulo={grifo?.nota ? 'Mudar nota' : 'Anotar'}
            onPress={() => onFolha('nota')}
          />
          {umaPalavraSo(aberto.trecho) && (
            <Botao desenho="lupa" rotulo="Dicionário" onPress={() => onFolha('dicionario')} />
          )}
          {podeTraduzir && (
            <Botao desenho="folhas" rotulo="Traduzir" onPress={() => onFolha('traducao')} />
          )}
        </View>
      </View>
    </View>
  );
}

function Botao({
  desenho,
  rotulo,
  onPress,
}: {
  desenho: Ferramenta;
  rotulo: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [estilos.ferramenta, pressed && estilos.pressionada]}
    >
      <DesenhoDaFerramenta qual={desenho} />
      <Text style={[estilos.rotulo, estilos.rotuloDaFerramenta]}>{rotulo}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create((theme) => ({
  estojo: {
    position: 'absolute',
    left: 0,
    right: 0,
    overflow: 'hidden',
    backgroundColor: theme.arte.estojo.feltro,
    borderTopWidth: 3,
    borderTopColor: theme.arte.estojo.latao,
    boxShadow: theme.arte.estojo.sombra,
  },
  cabeca: { flexDirection: 'row', alignItems: 'center', paddingLeft: theme.esp[5] },
  trecho: { ...tipo.microcopy, flex: 1, color: theme.arte.estojo.creme },
  apagar: {
    minHeight: ALVO_MINIMO,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[2],
    paddingHorizontal: theme.esp[3],
  },
  rotulo: { ...tipo.ferramenta, color: theme.arte.estojo.creme },
  conteudo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: theme.esp[4],
    paddingHorizontal: theme.esp[3],
  },
  canetas: { flexDirection: 'row', height: CANETA.altura },
  // A caneta tem 42 de largura; o vão entre elas completa o alvo de toque.
  caneta: { minWidth: ALVO_MINIMO, alignItems: 'center', transform: [{ translateY: 12 }] },
  canetaErguida: { transform: [{ translateY: 0 }] },
  ferramentas: { flexDirection: 'row' },
  ferramenta: { width: 66, minHeight: 75, alignItems: 'center' },
  pressionada: { transform: [{ translateY: 2 }] },
  rotuloDaFerramenta: { paddingTop: theme.esp[2], textAlign: 'center' },
}));
