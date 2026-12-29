import type { FichaDoArquivo } from '@bookworm/core';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import type { Obra } from '../../dados/schema';
import { assuntoLegivel, dadosDoArquivo } from '../../ficha';
import { tipo } from '../../tema/tipografia';

/** O verso da ficha: o que veio no arquivo, e só o que veio. */
export function BwVersoDaFicha({
  obra,
  arquivo,
}: {
  obra: Obra;
  /** undefined enquanto o arquivo é lido. */
  arquivo: FichaDoArquivo | null | undefined;
}) {
  const dados = dadosDoArquivo(arquivo ?? null, obra);
  const assuntos = arquivo?.assuntos ?? [];
  const sinopse = arquivo?.sinopse;
  return (
    <>
      <View style={estilos.cabeca}>
        <Text style={estilos.kicker}>Verso</Text>
        <Text accessibilityRole="header" style={estilos.titulo}>
          O que veio no arquivo
        </Text>
      </View>
      {sinopse && (
        <View style={estilos.dado}>
          <Text style={estilos.rotulo}>Sinopse</Text>
          <Text style={estilos.valor}>{sinopse}</Text>
        </View>
      )}
      {assuntos.length > 0 && (
        <View style={estilos.dado}>
          <Text style={estilos.rotulo}>Assuntos</Text>
          {assuntos.map((a) => (
            <Text key={a} style={estilos.valor}>
              {assuntoLegivel(a)}
            </Text>
          ))}
        </View>
      )}
      {dados.map((d) => (
        <View key={d.rotulo} style={estilos.dado}>
          <Text style={estilos.rotulo}>{d.rotulo}</Text>
          <Text style={estilos.valor}>{d.valor}</Text>
          {d.nota && <Text style={estilos.nota}>{d.nota}</Text>}
        </View>
      ))}
      {arquivo !== undefined && dados.length === 1 && !sinopse && assuntos.length === 0 && (
        <Text style={estilos.pouco}>Foi só isso que ele trouxe. O resto da ficha é seu.</Text>
      )}
    </>
  );
}

const estilos = StyleSheet.create((theme) => ({
  cabeca: {
    paddingBottom: theme.esp[4],
    borderBottomWidth: 2,
    borderBottomColor: theme.sup.papelFundo.acento,
  },
  kicker: {
    ...tipo.kicker,
    color: theme.sup.papelFundo.acento,
  },
  titulo: {
    ...tipo.tituloCapitulo,
    color: theme.sup.papelFundo.tinta,
  },
  dado: {
    paddingVertical: theme.esp[3],
    borderBottomWidth: 1,
    borderBottomColor: theme.sup.papelFundo.borda,
  },
  rotulo: {
    ...tipo.kicker,
    letterSpacing: 1.2,
    color: theme.sup.papelFundo.tintaFraca,
  },
  valor: {
    ...tipo.corpo,
    color: theme.sup.papelFundo.tinta,
  },
  nota: {
    ...tipo.marginalia,
    color: theme.sup.papelFundo.tintaFraca,
  },
  pouco: {
    ...tipo.microcopy,
    paddingTop: theme.esp[4],
    color: theme.sup.papelFundo.tintaFraca,
  },
}));
