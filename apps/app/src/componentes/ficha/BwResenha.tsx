import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import type { MudancaNaFicha } from '../../dados/ficha';
import type { Ficha } from '../../dados/schema';
import { assinaturaDaResenha, FIOS_DA_RESENHA, puxarFio } from '../../ficha';
import { esp } from '../../tema/espacamento';
import { ALVO_MINIMO } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { BwBotao } from '../BwBotao';

/** Papel pautado: o passo da pauta é a entrelinha do texto (RN-DS.5). */
const PASSO_DA_PAUTA = esp[6];
const LINHAS_MINIMAS = 8;

/**
 * A resenha, só da leitora: uma folha dobrada até ela querer escrever, um rascunho pautado que se
 * guarda sozinho e, quando ela quiser, o texto passado a limpo.
 */
export function BwResenha({
  ficha,
  pagina,
  onMudar,
}: {
  ficha: Ficha;
  /** A página em que ela está, para a assinatura; null se não se sabe. */
  pagina: number | null;
  onMudar: (mudanca: MudancaNaFicha) => void;
}) {
  const { theme } = useUnistyles();
  const rascunho = ficha.resenha ?? '';
  const limpaEm = ficha.resenhaLimpaEm;
  const [desdobrada, setDesdobrada] = useState(false);
  const [altura, setAltura] = useState(0);
  const linhas = Math.max(LINHAS_MINIMAS, Math.round(altura / PASSO_DA_PAUTA));

  return (
    <View>
      <Text style={estilos.kicker}>Resenha</Text>
      <Text accessibilityRole="header" style={estilos.titulo}>
        {limpaEm
          ? 'Passada a limpo'
          : rascunho || desdobrada
            ? 'Em rascunho'
            : 'Uma folha em branco'}
      </Text>

      {limpaEm ? (
        <>
          <View style={[estilos.folha, estilos.limpa]}>
            <Text style={estilos.corpo}>{rascunho}</Text>
            <Text style={estilos.assinatura}>
              {assinaturaDaResenha(limpaEm, ficha.resenhaPagina)}
            </Text>
          </View>
          <View style={estilos.botao}>
            <BwBotao
              rotulo="Voltar ao rascunho"
              onPress={() => onMudar({ resenhaLimpaEm: null, resenhaPagina: null })}
            />
          </View>
        </>
      ) : !rascunho && !desdobrada ? (
        <Pressable
          onPress={() => setDesdobrada(true)}
          accessibilityRole="button"
          accessibilityLabel="Desdobrar a folha da resenha"
          style={[estilos.folha, estilos.dobrada]}
        >
          <Text style={estilos.manuscrito}>para quando der vontade</Text>
          <Text style={estilos.convite}>Desdobrar a folha</Text>
        </Pressable>
      ) : (
        <>
          <Text style={estilos.recado}>Sem prazo e sem tamanho. Guarda sozinha.</Text>
          <View style={[estilos.folha, estilos.pautada]}>
            <View importantForAccessibility="no-hide-descendants" style={estilos.pautas}>
              {Array.from({ length: linhas }, (_, i) => i).map((i) => (
                <View key={i} style={estilos.pauta} />
              ))}
            </View>
            <TextInput
              value={rascunho}
              onChangeText={(t) => onMudar({ resenha: t || null })}
              // Apagar tudo não pode dobrar a folha debaixo de quem escreve.
              onFocus={() => setDesdobrada(true)}
              onLayout={(e) => setAltura(e.nativeEvent.layout.height)}
              multiline
              scrollEnabled={false}
              placeholder="comece de qualquer lugar"
              placeholderTextColor={theme.sup.papel.tintaFraca}
              accessibilityLabel="Rascunho da resenha"
              style={estilos.campo}
            />
          </View>
          {rascunho.trim() !== '' && (
            <View style={estilos.botao}>
              <BwBotao
                rotulo="Passar a limpo"
                onPress={() =>
                  onMudar({
                    resenha: rascunho.trim(),
                    resenhaLimpaEm: Date.now(),
                    resenhaPagina: pagina,
                  })
                }
              />
            </View>
          )}
          <Text style={estilos.seTravar}>Se travar, puxe um fio</Text>
          {FIOS_DA_RESENHA.map((fio) => (
            <Pressable
              key={fio}
              onPress={() => onMudar({ resenha: puxarFio(rascunho, fio) })}
              accessibilityRole="button"
              accessibilityHint="Começa uma linha nova na resenha"
              style={estilos.fio}
            >
              <Text style={estilos.fioTexto}>{fio}…</Text>
            </Pressable>
          ))}
        </>
      )}
    </View>
  );
}

const estilos = StyleSheet.create((theme) => {
  const sup = theme.sup.papelFundo;
  return {
    kicker: { ...tipo.kicker, color: sup.acento },
    titulo: { ...tipo.tituloCapitulo, color: sup.tinta },
    recado: { ...tipo.microcopy, color: sup.tintaFraca },
    folha: {
      marginTop: theme.esp[4],
      backgroundColor: theme.sup.papel.fundo,
      boxShadow: sup.sombra.pousado,
    },
    limpa: { padding: theme.esp[5], gap: theme.esp[5] },
    corpo: { ...tipo.corpo, color: sup.tinta },
    assinatura: { ...tipo.corpoPequeno, color: sup.tintaFraca },
    botao: { alignSelf: 'flex-start', marginTop: theme.esp[4] },
    dobrada: { paddingHorizontal: theme.esp[5] },
    manuscrito: {
      ...tipo.etiquetaManuscrita,
      fontFamily: tipo.marginalia.fontFamily,
      paddingVertical: theme.esp[4],
      color: sup.tinta,
    },
    convite: {
      ...tipo.corpo,
      fontFamily: tipo.dadoTabular.fontFamily,
      paddingVertical: theme.esp[4],
      borderTopWidth: 1,
      borderTopColor: sup.borda,
      color: sup.acento,
    },
    pautada: { padding: theme.esp[4] },
    // A pauta sobe para o traço cair na linha de base, não no pé da entrelinha.
    pautas: {
      position: 'absolute',
      left: 12,
      right: 12,
      top: 4,
    },
    pauta: {
      height: PASSO_DA_PAUTA,
      borderBottomWidth: 1,
      borderBottomColor: theme.arte.ficha.pauta,
    },
    campo: {
      ...tipo.corpo,
      minHeight: LINHAS_MINIMAS * PASSO_DA_PAUTA,
      padding: 0,
      textAlignVertical: 'top',
      color: sup.tinta,
    },
    seTravar: {
      ...tipo.kicker,
      letterSpacing: 1.2,
      marginTop: theme.esp[6],
      color: sup.tintaFraca,
    },
    fio: {
      minHeight: ALVO_MINIMO,
      justifyContent: 'center',
      borderBottomWidth: 1,
      borderBottomColor: sup.borda,
    },
    fioTexto: { ...tipo.microcopy, color: sup.tinta },
  };
});
