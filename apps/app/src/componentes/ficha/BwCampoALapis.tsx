import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { ALVO_MINIMO } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { BwBotao } from '../BwBotao';
import { BwIcone } from '../BwIcone';
import { BwLinhaDaFicha } from './BwLinhaDaFicha';

/**
 * Uma linha da ficha que a leitora preenche à mão: lida, é manuscrito com um lápis ao lado; em
 * branco, é o convite. Sair do campo guarda, para nada se perder.
 */
export function BwCampoALapis({
  rotulo,
  valor,
  convite,
  onGuardar,
  maximo = 140,
}: {
  rotulo: string;
  valor: string | null;
  convite: string;
  onGuardar: (texto: string) => void;
  maximo?: number;
}) {
  const { theme } = useUnistyles();
  const [texto, setTexto] = useState<string | null>(null);

  function guardar() {
    if (texto === null) return;
    setTexto(null);
    if (texto.trim() !== (valor ?? '')) onGuardar(texto.trim());
  }

  return (
    <BwLinhaDaFicha rotulo={rotulo}>
      {texto !== null ? (
        <View style={estilos.edicao}>
          <TextInput
            value={texto}
            onChangeText={setTexto}
            onBlur={guardar}
            onSubmitEditing={guardar}
            autoFocus
            returnKeyType="done"
            maxLength={maximo}
            placeholder={convite}
            placeholderTextColor={theme.sup.papel.tintaFraca}
            accessibilityLabel={rotulo}
            style={estilos.campo}
          />
          <View style={estilos.botao}>
            <BwBotao variante="primario" rotulo="Anotar" onPress={guardar} />
          </View>
        </View>
      ) : (
        <Pressable
          onPress={() => setTexto(valor ?? '')}
          accessibilityRole="button"
          accessibilityLabel={`${rotulo}: ${valor ?? 'em branco'}`}
          accessibilityHint="Toque para anotar"
          style={estilos.lida}
        >
          <Text style={estilos.manuscrito(Boolean(valor))}>{valor ?? convite}</Text>
          <BwIcone traco="lapis" cor={theme.arte.ficha.clipe} />
        </Pressable>
      )}
    </BwLinhaDaFicha>
  );
}

const estilos = StyleSheet.create((theme) => ({
  lida: {
    minHeight: ALVO_MINIMO,
    paddingVertical: theme.esp[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[3],
  },
  manuscrito: (escrito: boolean) => ({
    ...tipo.etiquetaManuscrita,
    fontFamily: tipo.marginalia.fontFamily,
    flex: 1,
    color: escrito ? theme.sup.papel.tinta : theme.sup.papel.tintaFraca,
  }),
  edicao: { paddingVertical: theme.esp[3], gap: theme.esp[3] },
  campo: {
    ...tipo.etiquetaManuscrita,
    fontFamily: tipo.marginalia.fontFamily,
    minHeight: ALVO_MINIMO,
    paddingHorizontal: theme.esp[3],
    paddingVertical: theme.esp[3],
    backgroundColor: theme.arte.ficha.campo,
    borderBottomWidth: 2,
    borderBottomColor: theme.sup.papel.acento,
    color: theme.sup.papel.tinta,
  },
  botao: { alignSelf: 'flex-start' },
}));
