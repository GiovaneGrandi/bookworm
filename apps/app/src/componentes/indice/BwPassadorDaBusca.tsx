import { Image, Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { posicaoNoPassador } from '../../indiceDoLivro';
import { ALVO_MINIMO } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { LUPA } from '../BwIconesDoLeitor';
import { iconeEmImagem } from '../iconeEmImagem';

const ACIMA = 'M6 15l6-6 6 6';
const ABAIXO = 'M6 9l6 6 6-6';
const LISTA = 'M9 6h11 M9 12h11 M9 18h11 M4 6h1 M4 12h1 M4 18h1';
const FECHAR = 'M6 6l12 12 M18 6L6 18';
const LADO = 20;

/**
 * Depois de abrir um achado, a busca fica no rodapé, como na busca de conversas: o termo, "3 de
 * 5", as setas para o achado anterior e o seguinte, a lista e o fechar.
 */
export function BwPassadorDaBusca({
  termo,
  indice,
  total,
  temMais,
  bottom,
  onAnterior,
  onProximo,
  onLista,
  onFechar,
}: {
  termo: string;
  indice: number;
  total: number;
  temMais: boolean;
  bottom: number;
  onAnterior: () => void;
  onProximo: () => void;
  onLista: () => void;
  onFechar: () => void;
}) {
  const { theme } = useUnistyles();
  const tinta = theme.sup.mesa.tinta;
  const apagada = theme.sup.mesa.borda;
  const primeiro = indice === 0;
  const ultimo = indice >= total - 1 && !temMais;
  const icone = (traco: string, cor: string = tinta) => iconeEmImagem(traco, cor, LADO);
  return (
    <View style={[estilos.barra, { paddingBottom: bottom }]}>
      <Pressable
        onPress={onLista}
        accessibilityRole="button"
        accessibilityLabel={`Busca por ${termo}: ver a lista de achados`}
        style={estilos.termo}
      >
        <Image
          source={{ uri: iconeEmImagem(LUPA, theme.sup.mesa.acento, 18) ?? undefined }}
          style={estilos.lupa}
          fadeDuration={0}
        />
        <Text style={estilos.termoTexto} numberOfLines={1}>
          “{termo}”
        </Text>
      </Pressable>
      <Text style={estilos.contagem} accessibilityLiveRegion="polite">
        {posicaoNoPassador(indice, total, temMais)}
      </Text>
      <Botao
        uri={icone(ACIMA, primeiro ? apagada : tinta)}
        rotulo="Achado anterior"
        desligado={primeiro}
        onPress={onAnterior}
      />
      <Botao
        uri={icone(ABAIXO, ultimo ? apagada : tinta)}
        rotulo="Próximo achado"
        desligado={ultimo}
        onPress={onProximo}
      />
      <Botao uri={icone(LISTA)} rotulo="Lista de achados" onPress={onLista} />
      <Botao uri={icone(FECHAR)} rotulo="Fechar a busca" onPress={onFechar} />
    </View>
  );
}

function Botao({
  uri,
  rotulo,
  desligado = false,
  onPress,
}: {
  uri: string | null;
  rotulo: string;
  desligado?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desligado}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled: desligado }}
      style={({ pressed }) => [estilos.botao, pressed && estilos.pressionado]}
    >
      {uri && <Image source={{ uri }} style={estilos.icone} fadeDuration={0} />}
    </Pressable>
  );
}

const estilos = StyleSheet.create((theme) => ({
  barra: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: theme.esp[5],
    paddingRight: theme.esp[1],
    backgroundColor: theme.sup.mesa.fundo,
    boxShadow: theme.sup.mesa.sombra.erguido,
  },
  termo: {
    flex: 1,
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[3],
  },
  lupa: { width: 18, height: 18 },
  termoTexto: { ...tipo.microcopy, color: theme.sup.mesa.tinta, flexShrink: 1 },
  contagem: {
    ...tipo.corpo,
    fontVariant: ['tabular-nums'],
    color: theme.sup.mesa.tinta,
    paddingHorizontal: theme.esp[2],
  },
  botao: {
    width: ALVO_MINIMO,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressionado: { opacity: 0.7 },
  icone: { width: LADO, height: LADO },
}));
