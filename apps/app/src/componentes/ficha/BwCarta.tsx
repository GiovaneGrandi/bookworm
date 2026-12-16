import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import type { MudancaNaFicha } from '../../dados/ficha';
import type { Ficha, Obra } from '../../dados/schema';
import { dataCurta, textosDaCarta } from '../../ficha';
import { ALVO_MINIMO, giro } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { BwBotao } from '../BwBotao';
import { BwIcone } from '../BwIcone';
import { useMetades } from '../useMetades';

/**
 * A primeira impressão, numa carta para o fim do livro: escreve-se e lacra-se no envelope, e ela
 * volta aberta quando o livro é lido. O que se digita é guardado na hora.
 */
export function BwCarta({
  obra,
  ficha,
  onMudar,
  onAviso,
}: {
  obra: Obra;
  ficha: Ficha;
  onMudar: (mudanca: MudancaNaFicha) => void;
  onAviso: (texto: string, desfazer: () => void) => void;
}) {
  const { theme } = useUnistyles();
  // A tela menos a margem da mesa e a do cartão, dos dois lados: os triângulos pedem pixels.
  const { largura: janela, metades } = useMetades();
  const largura = (metades ? janela / 2 : janela) - 4 * theme.esp[5];
  // O texto de antes, enquanto ela escreve: "Agora não" volta para ele.
  const [antes, setAntes] = useState<string | null>(null);
  const { kicker, titulo, convite } = textosDaCarta(obra.estado, obra.progresso);
  const fim = obra.estado === 'concluido';
  const { carta, cartaEm } = ficha;

  function apagar() {
    onMudar({ carta: null, cartaEm: null, cartaLacrada: false });
    onAviso('Carta apagada.', () => onMudar({ carta, cartaEm, cartaLacrada: false }));
  }

  function lacrar() {
    const texto = carta?.trim();
    onMudar(
      texto
        ? { carta: texto, cartaEm: cartaEm ?? Date.now(), cartaLacrada: true }
        : { carta: null, cartaEm: null, cartaLacrada: false }
    );
    setAntes(null);
  }

  return (
    <View>
      <Text style={estilos.kicker}>{kicker}</Text>
      <Text accessibilityRole="header" style={estilos.titulo}>
        {titulo}
      </Text>

      {antes !== null ? (
        <View style={estilos.bloco}>
          <TextInput
            value={carta ?? ''}
            onChangeText={(t) => onMudar({ carta: t || null })}
            multiline
            autoFocus
            placeholder="do jeito que vier"
            placeholderTextColor={theme.sup.papelFundo.tintaFraca}
            accessibilityLabel={kicker}
            style={estilos.campo(162)}
          />
          <View style={estilos.botoes}>
            <BwBotao variante="primario" rotulo="Lacrar no envelope" onPress={lacrar} />
            <Pressable
              onPress={() => {
                onMudar({ carta: antes || null });
                setAntes(null);
              }}
              accessibilityRole="button"
              style={estilos.acao}
            >
              <Text style={estilos.acaoTexto}>Agora não</Text>
            </Pressable>
          </View>
        </View>
      ) : !carta ? (
        <Pressable
          onPress={() => setAntes('')}
          accessibilityRole="button"
          accessibilityLabel={`${titulo}. Escrever e lacrar no envelope`}
          style={estilos.bloco}
        >
          <View style={[estilos.folha, estilos.folhaVazia]}>
            <BwIcone traco="broto" cor={theme.sup.papel.acento} lado={27} />
            <Text style={[estilos.manuscrito, estilos.centro]}>{convite}</Text>
          </View>
          <Bolso largura={largura} />
          <Text style={[estilos.convite, estilos.centro]}>Escrever e lacrar no envelope</Text>
        </Pressable>
      ) : ficha.cartaLacrada && !fim ? (
        <View style={estilos.bloco}>
          <Pressable
            onPress={() => onMudar({ cartaLacrada: false })}
            accessibilityRole="button"
            accessibilityLabel={`Carta lacrada${cartaEm ? ` em ${dataCurta(cartaEm)}` : ''}, para abrir quando o livro acabar`}
            accessibilityHint="Abre o envelope"
            style={estilos.envelope}
          >
            <View style={estilos.aba(largura / 2)} />
            <View style={estilos.lacre}>
              <BwIcone traco="broto" cor={theme.sup.papel.fundo} lado={27} />
            </View>
            <View style={estilos.destino}>
              <Text style={estilos.manuscrito}>para abrir quando o livro acabar</Text>
              {cartaEm && <Text style={estilos.data}>{dataCurta(cartaEm)}</Text>}
            </View>
          </Pressable>
          <Text style={estilos.recado}>
            Ela volta para você na última página. Se a curiosidade vier antes, é só abrir.
          </Text>
        </View>
      ) : (
        <View style={estilos.bloco}>
          <View style={estilos.folha}>
            {cartaEm && <Text style={estilos.data}>{dataCurta(cartaEm)}</Text>}
            <Text style={estilos.manuscrito}>{carta}</Text>
          </View>
          <Bolso largura={largura} />
          <View style={estilos.botoes}>
            {!fim && <BwBotao variante="primario" rotulo="Lacrar" onPress={lacrar} />}
            <BwBotao rotulo="Reescrever" onPress={() => setAntes(carta)} />
            <Pressable onPress={apagar} accessibilityRole="button" style={estilos.acao}>
              <Text style={estilos.acaoTexto}>Apagar</Text>
            </Pressable>
          </View>
        </View>
      )}

      {fim && (
        <View style={estilos.bloco}>
          <Text style={estilos.kicker}>E agora, no fim?</Text>
          <TextInput
            value={ficha.depois ?? ''}
            onChangeText={(t) => onMudar({ depois: t || null })}
            multiline
            placeholder="o que mudou desde a carta"
            placeholderTextColor={theme.sup.papelFundo.tintaFraca}
            accessibilityLabel="E agora, no fim?"
            style={estilos.campo(108)}
          />
        </View>
      )}
    </View>
  );
}

/** O bolso do envelope aberto: cobre o pé da folha, com o decote em V. */
function Bolso({ largura }: { largura: number }) {
  return (
    <View style={estilos.bolso}>
      <View style={estilos.ladoEsquerdo(largura / 2)} />
      <View style={estilos.ladoDireito(largura / 2)} />
      <View style={estilos.fundoDoBolso} />
    </View>
  );
}

const estilos = StyleSheet.create((theme) => {
  const sup = theme.sup.papelFundo;
  const manuscrito = {
    ...tipo.etiquetaManuscrita,
    fontFamily: tipo.marginalia.fontFamily,
    color: sup.tinta,
  };
  const lado = {
    position: 'absolute',
    top: 0,
    width: 0,
    height: 0,
    borderBottomWidth: 36,
    borderBottomColor: theme.arte.ficha.envelopeBolso,
  } as const;
  return {
    bloco: { marginTop: theme.esp[5] },
    centro: { textAlign: 'center' },
    kicker: { ...tipo.kicker, color: sup.acento },
    titulo: { ...tipo.tituloCapitulo, color: sup.tinta },
    recado: { ...tipo.microcopy, marginTop: theme.esp[5], color: sup.tintaFraca },
    manuscrito,
    data: { ...tipo.corpoPequeno, color: sup.tinta },
    botoes: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.esp[3],
      marginTop: theme.esp[4],
    },
    acao: {
      minHeight: ALVO_MINIMO,
      justifyContent: 'center',
      paddingHorizontal: theme.esp[3],
    },
    acaoTexto: {
      ...tipo.corpo,
      fontFamily: tipo.dadoTabular.fontFamily,
      color: sup.tinta,
    },
    campo: (minHeight: number) => ({
      ...manuscrito,
      minHeight,
      marginTop: theme.esp[2],
      padding: theme.esp[3],
      textAlignVertical: 'top',
      backgroundColor: theme.arte.ficha.campo,
      borderBottomWidth: 2,
      borderBottomColor: sup.acento,
    }),
    envelope: {
      height: 189,
      backgroundColor: theme.arte.ficha.envelope,
      boxShadow: sup.sombra.pousado,
      transform: [{ rotate: giro.plaqueta }],
    },
    // Triângulos: uma borda colorida entre duas transparentes.
    aba: (meia: number) => ({
      position: 'absolute',
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      borderTopWidth: 93,
      borderTopColor: theme.arte.ficha.envelopeAba,
      borderLeftWidth: meia,
      borderLeftColor: 'transparent',
      borderRightWidth: meia,
      borderRightColor: 'transparent',
    }),
    lacre: {
      position: 'absolute',
      top: 57,
      alignSelf: 'center',
      width: 54,
      height: 54,
      borderRadius: 27,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.arte.ficha.lacre,
      borderWidth: 6,
      borderColor: theme.arte.ficha.lacreBorda,
      boxShadow: sup.sombra.pousado,
    },
    destino: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 12,
      alignItems: 'center',
    },
    folha: {
      marginHorizontal: theme.esp[3],
      padding: theme.esp[5],
      paddingBottom: theme.esp[7],
      gap: theme.esp[2],
      backgroundColor: theme.sup.papel.fundo,
      boxShadow: sup.sombra.pousado,
    },
    folhaVazia: { alignItems: 'center' },
    bolso: { height: 81, marginTop: -27 },
    ladoEsquerdo: (meia: number) => ({
      ...lado,
      left: 0,
      borderRightWidth: meia,
      borderRightColor: 'transparent',
    }),
    ladoDireito: (meia: number) => ({
      ...lado,
      right: 0,
      borderLeftWidth: meia,
      borderLeftColor: 'transparent',
    }),
    fundoDoBolso: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 35,
      bottom: 0,
      backgroundColor: theme.arte.ficha.envelopeBolso,
    },
    convite: {
      ...tipo.corpo,
      fontFamily: tipo.dadoTabular.fontFamily,
      paddingVertical: theme.esp[4],
      color: sup.acento,
    },
  };
});
