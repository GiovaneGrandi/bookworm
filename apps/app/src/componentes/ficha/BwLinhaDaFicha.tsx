import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { tipo } from '../../tema/tipografia';

/** Uma linha da ficha catalográfica: o rótulo, o fio verde e o que vai do lado de lá. */
export function BwLinhaDaFicha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <View style={estilos.linha}>
      <Text style={estilos.rotulo}>{rotulo}</Text>
      <View style={estilos.lado}>{children}</View>
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  linha: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: theme.sup.papel.borda,
  },
  rotulo: {
    ...tipo.kicker,
    letterSpacing: 1.2,
    width: 90,
    paddingTop: theme.esp[5],
    paddingBottom: theme.esp[3],
    paddingRight: theme.esp[2],
    color: theme.sup.papel.tintaFraca,
  },
  lado: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    paddingLeft: theme.esp[4],
    borderLeftWidth: 1,
    borderLeftColor: theme.sup.papel.acento,
  },
}));
