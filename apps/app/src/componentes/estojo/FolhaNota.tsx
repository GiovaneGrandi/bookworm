import { NOTA_MAX } from '@bookworm/core';
import { useEffect, useState } from 'react';
import { Keyboard, TextInput } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { tipo } from '../../tema/tipografia';
import { BwBotao } from '../BwBotao';
import { BwFolhaDoEstojo, type SuperficieDoEstojo } from './BwFolhaDoEstojo';

/** A nota a lápis de um grifo (RN-02.19). */
export function FolhaNota({
  nota,
  superficie,
  onFechar,
  onGuardar,
  onApagar,
  onDigitar,
}: {
  nota: string | null;
  superficie: SuperficieDoEstojo;
  onFechar: () => void;
  onGuardar: (nota: string) => void;
  /** Só num grifo que já existe. */
  onApagar?: () => void;
  onDigitar?: () => void;
}) {
  const { theme } = useUnistyles();
  const [texto, setTexto] = useState(nota ?? '');
  // O campo abre o teclado sozinho; ao guardar, apagar ou fechar, a folha some e o teclado vai junto.
  useEffect(() => () => Keyboard.dismiss(), []);
  return (
    <BwFolhaDoEstojo
      titulo="Nota a lápis"
      superficie={superficie}
      onFechar={onFechar}
      acoes={
        <>
          <BwBotao
            variante="primario"
            superficie={superficie}
            rotulo="Guardar"
            onPress={() => onGuardar(texto)}
          />
          {onApagar && <BwBotao superficie={superficie} rotulo="Apagar grifo" onPress={onApagar} />}
        </>
      }
    >
      <TextInput
        value={texto}
        onChangeText={(t) => {
          setTexto(t);
          onDigitar?.();
        }}
        autoFocus
        multiline
        maxLength={NOTA_MAX}
        placeholder="o que você quer lembrar?"
        placeholderTextColor={theme.sup[superficie].tintaFraca}
        accessibilityLabel="Sua nota"
        style={estilos.campo(superficie)}
      />
    </BwFolhaDoEstojo>
  );
}

const estilos = StyleSheet.create((theme) => ({
  campo: (s: SuperficieDoEstojo) => ({
    ...tipo.notaALapis,
    minHeight: 117,
    maxHeight: 198,
    padding: theme.esp[4],
    textAlignVertical: 'top',
    color: theme.sup[s].tinta,
    backgroundColor: s === 'papel' ? theme.arte.ficha.campo : theme.sup.mesa.fundo,
    borderBottomWidth: 2,
    borderBottomColor: theme.sup[s].acento,
  }),
}));
