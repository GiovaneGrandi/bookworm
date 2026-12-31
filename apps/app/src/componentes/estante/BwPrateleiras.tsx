import { type ReactNode, useState } from 'react';
import { type GestureResponderEvent, Image, Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import type { Obra } from '../../dados/schema';
import {
  capaParaMostrar,
  corDaCapa,
  marcaDaCapa,
  respiroDaDobra,
  rotuloDaCapa,
} from '../../estante';
import { capasPorMetade, estanteAlta } from '../../janela';
import { ALVO_MINIMO, espelhar, giro } from '../../tema/geometria';
import { tipo, tipoMiniatura } from '../../tema/tipografia';
import { useMetades } from '../useMetades';

const POR_PRATELEIRA = 3;
/** Os lugares vazios da última prateleira, para as capas não esticarem. */
const VAOS = ['vao-1', 'vao-2', 'vao-3', 'vao-4'] as const;
/** Antes de medir a fileira, quem cai começa bem acima, fora de vista. */
const QUEDA_SEM_MEDIDA = 2000;
/** Folga acima do alto da estante, para a capa começar inteira fora de vista. */
const FOLGA_DA_QUEDA = 54;

/**
 * As prateleiras presas na parede (direção B): três capas de frente por prateleira, cada fileira
 * apoiada numa tábua de madeira. Com o aparelho aberto são duas prateleiras por fileira, uma de cada
 * lado da dobra, com quatro capas ou, na tela alta, três. Quem desenha a capa é quem chama.
 */
export function BwPrateleiras({
  obras,
  dobra,
  capa,
}: {
  obras: readonly Obra[];
  /** No Flip, a altura da dobra a partir do alto das prateleiras: nenhuma capa a cruza (RN-DV.22). */
  dobra?: number;
  /** `queda`: de quanto a capa sobe para ficar acima do alto da estante (ver BwChegada). */
  capa: (obra: Obra, queda: number) => ReactNode;
}) {
  const { theme } = useUnistyles();
  const [fundos, setFundos] = useState<Record<string, number>>({});
  const fileiras: Obra[][] = [];
  const janela = useMetades();
  const { metades } = janela;
  const porTabua = metades ? capasPorMetade(janela) : POR_PRATELEIRA;
  const alta = estanteAlta(janela);
  const porFileira = metades ? 2 * porTabua : POR_PRATELEIRA;
  for (let i = 0; i < obras.length; i += porFileira) {
    fileiras.push(obras.slice(i, i + porFileira));
  }
  const [alturaDaFileira, setAlturaDaFileira] = useState(0);
  const naDobra =
    dobra === undefined
      ? null
      : respiroDaDobra({
          fileiras: fileiras.length,
          altura: alturaDaFileira,
          vao: theme.esp[5],
          dobra,
        });
  return (
    <View style={[estilos.prateleiras, dobra !== undefined && estilos.prateleirasJuntas]}>
      {fileiras.map((livros, i) => {
        const chave = livros.map((o) => o.id).join();
        const queda = fundos[chave] ?? QUEDA_SEM_MEDIDA;
        return (
          <View
            key={chave}
            style={i === naDobra?.fileira && { marginTop: naDobra.respiro }}
            onLayout={({ nativeEvent: { layout } }) => {
              if (i === 0) setAlturaDaFileira(layout.height);
              const fundo = layout.y + layout.height + FOLGA_DA_QUEDA;
              setFundos((f) => (f[chave] === fundo ? f : { ...f, [chave]: fundo }));
            }}
          >
            <View style={estilos.tabuas}>
              {(metades ? [0, porTabua] : [0]).map((de) => {
                const naTabua = livros.slice(de, de + porTabua);
                return (
                  <View key={de} style={estilos.prateleira}>
                    <View style={[estilos.fileira, alta && estilos.fileiraAlta]}>
                      {naTabua.map((o) => (
                        <View key={o.id} style={estilos.lugar}>
                          {capa(o, queda)}
                        </View>
                      ))}
                      {VAOS.slice(0, porTabua - naTabua.length).map((v) => (
                        <View key={v} style={estilos.lugar} />
                      ))}
                    </View>
                    <View style={estilos.tabua} />
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/**
 * A capa na parede. O estado se vê no objeto, sem selo: quem está sendo lido tem a fita verde
 * pendurada, quem está em pausa leva uma tira de papel, quem já foi lido tem uma folha prensada.
 * Na escolha de uma parede nova, a capa marcada sobe e ganha um marcador de papel.
 */
export function BwCapaNaParede({
  obra,
  onAbrir,
  onSegurar,
  marcada,
}: {
  obra: Obra;
  onAbrir: () => void;
  onSegurar?: (e: GestureResponderEvent) => void;
  /** Só na escolha de livros: undefined fora dela. */
  marcada?: boolean;
}) {
  const cor = corDaCapa(obra);
  const autor = obra.autor ?? (obra.formato === 'pdf' ? 'PDF' : '');
  const escolhendo = marcada !== undefined;
  const imagem = capaParaMostrar(obra);
  return (
    <Pressable
      onPress={onAbrir}
      onLongPress={onSegurar}
      delayLongPress={420}
      accessibilityRole={escolhendo ? 'checkbox' : 'button'}
      accessibilityState={escolhendo ? { checked: marcada } : undefined}
      accessibilityLabel={
        escolhendo
          ? `${obra.titulo.replace(/\s+/g, ' ').trim()}${autor ? `, de ${autor}` : ''}`
          : rotuloDaCapa(obra)
      }
      accessibilityHint={escolhendo ? undefined : 'Segure para mais opções'}
      style={({ pressed }) => [
        estilos.capa,
        { backgroundColor: cor.fundo },
        (pressed || marcada) && estilos.erguida,
        escolhendo && !marcada && estilos.desmarcada,
      ]}
    >
      {imagem ? (
        <Image
          source={{ uri: imagem }}
          style={estilos.imagem}
          resizeMode="cover"
          fadeDuration={0}
        />
      ) : (
        <FaceDesenhada obra={obra} />
      )}

      {!escolhendo && obra.estado === 'lendo' && <View style={estilos.fita} />}
      {!escolhendo && obra.estado === 'em_pausa' && (
        <View style={estilos.tira}>
          <Text style={estilos.tiraTexto}>pausa</Text>
        </View>
      )}
      {!escolhendo && obra.estado === 'concluido' && <View style={estilos.folha} />}
      {marcada && (
        <View style={estilos.marcador}>
          <Text style={estilos.visto}>✓</Text>
        </View>
      )}
    </Pressable>
  );
}

/** A capa desenhada pelo app: a cor da obra, o título, o autor e a marca do estado. */
function FaceDesenhada({ obra }: { obra: Obra }) {
  const cor = corDaCapa(obra);
  const autor = obra.autor ?? (obra.formato === 'pdf' ? 'PDF' : '');
  return (
    <>
      <Text numberOfLines={3} style={[estilos.titulo, { color: cor.tinta }]}>
        {obra.titulo}
      </Text>
      <View style={estilos.pe}>
        <Text numberOfLines={1} style={[estilos.autor, { color: cor.tinta }]}>
          {autor}
        </Text>
        <Text style={[estilos.marca, { color: cor.tinta }]}>{marcaDaCapa(obra)}</Text>
      </View>
    </>
  );
}

/**
 * A capa em miniatura, sem estado nem toque: a da bandeja, onde a leitora escolhe entre a imagem
 * do arquivo e a desenhada pelo app.
 */
export function BwMiniaturaDeCapa({ obra, imagem }: { obra: Obra; imagem: string | null }) {
  return (
    <View style={[estilos.capa, { backgroundColor: corDaCapa(obra).fundo }]}>
      {imagem ? (
        <Image
          source={{ uri: imagem }}
          style={estilos.imagem}
          resizeMode="cover"
          fadeDuration={0}
        />
      ) : (
        <FaceDesenhada obra={obra} />
      )}
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  imagem: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
  },
  prateleiras: {
    gap: theme.esp[7],
  },
  // No Flip, duas fileiras cabem acima da dobra.
  prateleirasJuntas: { gap: theme.esp[5] },
  // O vão entre as duas tábuas passa da faixa livre da dobra (FAIXA_DA_DOBRA).
  tabuas: { flexDirection: 'row', alignItems: 'flex-end', gap: theme.esp[6] },
  prateleira: { flex: 1 },
  fileira: {
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: theme.esp[4],
    paddingHorizontal: theme.esp[2],
  },
  // Na estante alta as tábuas vão quase até as bordas, e as capas ficam folgadas sobre elas.
  fileiraAlta: { gap: theme.esp[5], paddingHorizontal: theme.esp[5] },
  lugar: { flex: 1 },
  tabua: {
    height: 12,
    backgroundColor: theme.arte.parede.prateleira,
    borderTopWidth: 3,
    borderTopColor: theme.arte.parede.filete,
    boxShadow: `0 12px 18px ${theme.arte.parede.sombra}`,
  },
  capa: {
    aspectRatio: 2 / 3,
    minHeight: ALVO_MINIMO,
    justifyContent: 'space-between',
    paddingTop: theme.esp[3],
    paddingHorizontal: theme.esp[2],
    paddingBottom: theme.esp[3],
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
    boxShadow: `inset 4px 0 0 ${theme.arte.estante.sombraCapa}, 3px 6px 9px ${theme.arte.parede.sombra}`,
  },
  erguida: { transform: [{ translateY: -6 }] },
  desmarcada: { opacity: 0.72 },
  titulo: {
    ...tipoMiniatura.tituloEstante,
  },
  pe: { gap: theme.esp[1] },
  autor: {
    ...tipoMiniatura.rodapeCapa,
    opacity: 0.85,
  },
  marca: {
    ...tipoMiniatura.rodapeCapa,
    opacity: 0.75,
  },
  fita: {
    position: 'absolute',
    right: 12,
    bottom: -36,
    width: 7,
    height: 42,
    zIndex: 3,
    backgroundColor: theme.arte.livro.fita.meio,
    borderBottomWidth: 4,
    borderBottomColor: theme.arte.livro.fita.borda,
  },
  tira: {
    position: 'absolute',
    right: -6,
    top: 18,
    paddingHorizontal: theme.esp[2],
    backgroundColor: theme.arte.parede.marcador,
    transform: [{ rotate: espelhar(giro.carimbo) }],
    boxShadow: `0 2px 4px ${theme.arte.parede.sombra}`,
  },
  tiraTexto: {
    ...tipo.marginalia,
    color: theme.sup.papel.tinta,
  },
  folha: {
    position: 'absolute',
    right: 9,
    top: -15,
    width: 13,
    height: 24,
    borderTopLeftRadius: 13,
    borderBottomRightRadius: 13,
    backgroundColor: theme.arte.parede.folhaPrensada,
    transform: [{ rotate: espelhar(giro.carimbo) }],
  },
  marcador: {
    position: 'absolute',
    left: '35%',
    top: -24,
    width: 24,
    height: 36,
    alignItems: 'center',
    backgroundColor: theme.arte.parede.marcador,
    boxShadow: `0 2px 4px ${theme.arte.parede.sombra}`,
  },
  visto: {
    ...tipo.etiquetaManuscrita,
    color: theme.sup.papel.acento,
  },
}));
