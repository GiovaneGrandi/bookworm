import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { FAIXA_DA_DOBRA } from '../janela';
import { ALVO_MINIMO } from '../tema/geometria';
import { tipo } from '../tema/tipografia';
import { BwBotao } from './BwBotao';
import { BwIcone } from './BwIcone';

/** De quanto em quanto os minutos da sessão são relidos. */
const RELER_MS = 15_000;

/**
 * Meio dobrado, o Flip para em pé sozinho: o texto fica na metade de cima, e esta é a de baixo,
 * com os botões de voltar e virar, o tempo da sessão, os ajustes e o Encerrar (RN-DV.21).
 */
export function BwBotoesDaLeitura({
  altura,
  base,
  titulo,
  posicao,
  minutos,
  onVoltar,
  onVirar,
  onAjustes,
  onEncerrar,
}: {
  altura: number;
  /** A área de gestos do sistema, no pé da tela. */
  base: number;
  titulo: string;
  posicao: string;
  /** Os minutos da sessão em curso; null sem sessão. */
  minutos: (() => number) | null;
  onVoltar: () => void;
  onVirar: () => void;
  onAjustes: () => void;
  /** Só com a sessão em curso. */
  onEncerrar?: () => void;
}) {
  const [, reler] = useState(0);
  const contando = minutos !== null;
  useEffect(() => {
    if (!contando) return undefined;
    const relogio = setInterval(() => reler((n) => n + 1), RELER_MS);
    return () => clearInterval(relogio);
  }, [contando]);

  return (
    <View style={[estilos.metade, { height: altura, paddingBottom: base }]}>
      <View style={estilos.cabeca}>
        <View style={estilos.livro}>
          <Text style={estilos.titulo} numberOfLines={1}>
            {titulo.replace(/\s+/g, ' ').trim()}
          </Text>
          <Text style={estilos.posicao} numberOfLines={1}>
            {posicao}
          </Text>
        </View>
        {minutos && (
          <View accessible style={estilos.tempo}>
            <Text style={estilos.minutos}>{minutos()} min</Text>
            <Text style={estilos.legenda}>nesta sessão</Text>
          </View>
        )}
      </View>
      <View style={estilos.viradas}>
        <Virada rotulo="voltar" descricao="Voltar uma página" onPress={onVoltar} />
        <Virada rotulo="virar" descricao="Virar a página" onPress={onVirar} avanca />
      </View>
      <View style={estilos.acoes}>
        <View style={estilos.acao}>
          <BwBotao rotulo="Ajustes" rotuloAcessivel="Ajustes de leitura" onPress={onAjustes} />
        </View>
        {onEncerrar && (
          <View style={estilos.acao}>
            <BwBotao
              rotulo="Encerrar"
              rotuloAcessivel="Encerrar a sessão de leitura"
              onPress={onEncerrar}
            />
          </View>
        )}
      </View>
    </View>
  );
}

function Virada({
  rotulo,
  descricao,
  avanca = false,
  onPress,
}: {
  rotulo: string;
  descricao: string;
  avanca?: boolean;
  onPress: () => void;
}) {
  const { theme } = useUnistyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={descricao}
      style={({ pressed }) => [estilos.virada, pressed && estilos.pressionada]}
    >
      <View style={avanca && estilos.espelhado}>
        <BwIcone traco="voltar" cor={theme.sup.papel.acento} lado={36} />
      </View>
      <Text style={estilos.rotulo}>{rotulo}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create((theme) => ({
  // O alto fica livre: é a faixa da dobra, sem texto nem toque.
  metade: {
    gap: theme.esp[5],
    paddingTop: FAIXA_DA_DOBRA,
    paddingHorizontal: theme.esp[5],
    backgroundColor: theme.sup.mesa.fundo,
  },
  cabeca: { flexDirection: 'row', justifyContent: 'space-between', gap: theme.esp[4] },
  livro: { flex: 1 },
  titulo: { ...tipo.realce, color: theme.sup.mesa.tinta },
  posicao: { ...tipo.microcopy, color: theme.sup.mesa.tintaFraca },
  tempo: { alignItems: 'flex-end' },
  minutos: { ...tipo.dadoTabular, color: theme.sup.mesa.tinta },
  legenda: { ...tipo.marginalia, color: theme.sup.mesa.tintaFraca },
  viradas: { flex: 1, flexDirection: 'row', gap: theme.esp[4] },
  virada: {
    flex: 1,
    minHeight: ALVO_MINIMO,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.esp[2],
    backgroundColor: theme.sup.papel.fundo,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: theme.sup.papel.borda,
    boxShadow: theme.sup.mesa.sombra.pousado,
  },
  pressionada: { transform: [{ translateY: 2 }], borderBottomWidth: 1 },
  espelhado: { transform: [{ scaleX: -1 }] },
  rotulo: { ...tipo.kickerAbertura, color: theme.sup.papel.tinta },
  acoes: { flexDirection: 'row', gap: theme.esp[4], paddingBottom: theme.esp[4] },
  acao: { flex: 1 },
}));
