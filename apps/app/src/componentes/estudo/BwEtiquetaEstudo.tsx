import { nomeDoIdioma } from '@bookworm/core';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { giro } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import type { Pacote } from './useModoEstudo';

/**
 * Sobre a página, enquanto o modo estudo está ligado: a etiqueta datilografada "tradução
 * automática" (RN-02.37), ou, sem o pacote de idioma, o bilhete de que o tutor vem quando ele
 * baixar (RN-02.36). Nunca bloqueia a leitura: não recebe toque.
 */
export function BwEtiquetaEstudo({
  pacote,
  faltam,
  topo,
}: {
  pacote: Pacote;
  faltam: readonly string[];
  topo: number;
}) {
  const pronto = pacote === 'pronto';
  const idiomas = faltam.map(nomeDoIdioma).join(' e ') || 'idioma';
  return (
    <View pointerEvents="none" style={[estilos.lugar, { top: topo }]}>
      {pronto ? (
        <View style={estilos.etiqueta}>
          <Text style={estilos.etiquetaTexto}>tradução automática</Text>
        </View>
      ) : (
        <View style={estilos.bilhete}>
          <Text style={estilos.bilheteTexto}>
            {pacote === 'semInternet'
              ? `Sem internet: o pacote de ${idiomas} ainda não chegou. O tutor aparece quando ele baixar.`
              : `Preparando o tutor: baixando o pacote de ${idiomas}…`}
          </Text>
        </View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  lugar: {
    position: 'absolute',
    right: theme.esp[3],
    left: theme.esp[6],
    alignItems: 'flex-end',
  },
  etiqueta: {
    backgroundColor: theme.sup.papel.fundo,
    borderWidth: 1,
    borderColor: theme.sup.papel.borda,
    paddingHorizontal: theme.esp[1],
    paddingVertical: 3,
    boxShadow: theme.sup.papel.sombra.pousado,
    transform: [{ rotate: giro.plaqueta }],
  },
  etiquetaTexto: {
    ...tipo.kicker,
    color: theme.sup.papel.tinta,
  },
  bilhete: {
    maxWidth: 270,
    backgroundColor: theme.sup.vegetal.fundo,
    borderWidth: 1,
    borderColor: theme.sup.vegetal.borda,
    padding: theme.esp[2],
    boxShadow: theme.sup.vegetal.sombra.erguido,
    transform: [{ rotate: giro.plaqueta }],
  },
  bilheteTexto: {
    ...tipo.corpoPequeno,
    color: theme.sup.vegetal.tinta,
  },
}));
