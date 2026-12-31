import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { ORIGENS, type Origem } from '../guiaDeOrigem';
import { ALVO_MINIMO } from '../tema/geometria';
import { tipo } from '../tema/tipografia';
import { BwIcone } from './BwIcone';

/** O guia da bandeja: uma linha por origem do livro, e só uma aberta de cada vez (RN-02.1i). */
export function BwGuiaDeOrigem() {
  const [aberta, setAberta] = useState<Origem['id'] | null>(null);
  return (
    <View style={estilos.guia}>
      <Text accessibilityRole="header" style={estilos.titulo}>
        De onde vem o seu livro?
      </Text>
      <Text style={estilos.texto}>
        Algumas lojas travam o arquivo com DRM, e ele só abre no aplicativo delas. Veja como trazer
        o seu.
      </Text>
      <View>
        {ORIGENS.map((o) => (
          <Linha
            key={o.id}
            origem={o}
            aberta={aberta === o.id}
            onAlternar={() => setAberta(aberta === o.id ? null : o.id)}
          />
        ))}
      </View>
    </View>
  );
}

function Linha({
  origem,
  aberta,
  onAlternar,
}: {
  origem: Origem;
  aberta: boolean;
  onAlternar: () => void;
}) {
  const { theme } = useUnistyles();
  return (
    <View style={estilos.linha}>
      <Pressable
        onPress={onAlternar}
        accessibilityRole="button"
        accessibilityState={{ expanded: aberta }}
        style={estilos.cabeca}
      >
        <Text style={estilos.nome}>{origem.nome}</Text>
        <View style={aberta && estilos.virado}>
          <BwIcone traco="abrir" cor={theme.sup.papel.acento} />
        </View>
      </Pressable>
      {aberta && (
        <View style={estilos.miolo}>
          {origem.passos.map((passo, i) => (
            <View key={passo} style={estilos.passo}>
              <Text style={estilos.numero}>{i + 1}.</Text>
              <Text style={estilos.passoTexto}>{passo}</Text>
            </View>
          ))}
          <View style={estilos.limite}>
            <Text style={estilos.texto}>{origem.limite}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  guia: { gap: theme.esp[3], marginTop: theme.esp[5], marginBottom: theme.esp[5] },
  titulo: { ...tipo.realce, color: theme.sup.papel.tinta },
  texto: { ...tipo.corpo, color: theme.sup.papel.tinta },
  linha: { borderBottomWidth: 1, borderBottomColor: theme.sup.papel.borda },
  cabeca: {
    minHeight: ALVO_MINIMO,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.esp[3],
  },
  nome: { ...tipo.realce, flex: 1, color: theme.sup.papel.acento },
  virado: { transform: [{ rotate: '180deg' }] },
  miolo: { gap: theme.esp[3], paddingBottom: theme.esp[5] },
  passo: { flexDirection: 'row', gap: theme.esp[3] },
  numero: { ...tipo.realce, color: theme.sup.papel.tintaFraca },
  passoTexto: { ...tipo.corpo, flex: 1, color: theme.sup.papel.tinta },
  limite: {
    borderLeftWidth: 3,
    borderLeftColor: theme.sup.papel.tintaFraca,
    paddingLeft: theme.esp[4],
  },
}));
