import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { desligar, ligar, useLigacoes } from '../../dados/ficha';
import { useObras } from '../../dados/obras';
import type { Obra } from '../../dados/schema';
import { corDaCapa } from '../../estante';
import { ALVO_MINIMO } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { BwIcone } from '../BwIcone';
import { BwLinhaDaFicha } from './BwLinhaDaFicha';

const umaLinha = (titulo: string) => titulo.replace(/\s+/g, ' ').trim();

/** "Ver também": os livros que a leitora ligou a este. A ligação aparece nas duas fichas. */
export function BwVerTambem({
  obra,
  onAbrir,
  onAviso,
}: {
  obra: Obra;
  onAbrir: (id: string) => void;
  onAviso: (texto: string, desfazer: () => void) => void;
}) {
  const { theme } = useUnistyles();
  const [escolhendo, setEscolhendo] = useState(false);
  const obras = useObras();
  const ids = useLigacoes(obra.id);
  const ligadas = obras.filter((o) => ids.includes(o.id));
  const outras = obras
    .filter((o) => o.id !== obra.id && !ids.includes(o.id))
    .sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
  if (ligadas.length === 0 && outras.length === 0) return null;

  return (
    <BwLinhaDaFicha rotulo="Ver também">
      {ligadas.map((o) => (
        <View key={o.id} style={estilos.ligada}>
          <Pressable
            onPress={() => onAbrir(o.id)}
            accessibilityRole="button"
            accessibilityLabel={`Ver a ficha de ${umaLinha(o.titulo)}`}
            style={[estilos.livro, estilos.livroLigado]}
          >
            <View style={[estilos.lombada, { backgroundColor: corDaCapa(o).fundo }]} />
            <Text numberOfLines={2} style={estilos.titulo}>
              {umaLinha(o.titulo)}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              desligar(obra.id, o.id);
              onAviso('Ligação desfeita.', () => ligar(obra.id, o.id));
            }}
            accessibilityRole="button"
            accessibilityLabel={`Desfazer a ligação com ${umaLinha(o.titulo)}`}
            style={estilos.tirar}
          >
            <BwIcone traco="tirar" cor={theme.sup.papel.tinta} />
          </Pressable>
        </View>
      ))}
      {escolhendo ? (
        <>
          <ScrollView nestedScrollEnabled style={estilos.lista}>
            {outras.map((o) => (
              <Pressable
                key={o.id}
                onPress={() => {
                  ligar(obra.id, o.id);
                  setEscolhendo(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Ligar a ${umaLinha(o.titulo)}`}
                style={[estilos.livro, estilos.opcao]}
              >
                <View style={[estilos.lombada, { backgroundColor: corDaCapa(o).fundo }]} />
                <Text numberOfLines={2} style={estilos.titulo}>
                  {umaLinha(o.titulo)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <Pressable
            onPress={() => setEscolhendo(false)}
            accessibilityRole="button"
            style={estilos.convite}
          >
            <Text style={estilos.deixar}>Deixar como está</Text>
          </Pressable>
        </>
      ) : (
        outras.length > 0 && (
          <Pressable
            onPress={() => setEscolhendo(true)}
            accessibilityRole="button"
            style={estilos.convite}
          >
            <Text style={estilos.lapis}>
              {ligadas.length ? 'ligar a mais um livro' : 'ligar a outro livro seu'}
            </Text>
          </Pressable>
        )
      )}
    </BwLinhaDaFicha>
  );
}

const estilos = StyleSheet.create((theme) => ({
  ligada: { flexDirection: 'row', alignItems: 'center' },
  livro: {
    minHeight: ALVO_MINIMO,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[3],
  },
  livroLigado: { flex: 1 },
  opcao: {
    borderBottomWidth: 1,
    borderBottomColor: theme.sup.papel.borda,
  },
  lombada: { width: 9, height: 27 },
  titulo: {
    ...tipo.microcopy,
    flex: 1,
    color: theme.sup.papel.tinta,
  },
  tirar: {
    width: ALVO_MINIMO,
    height: ALVO_MINIMO,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lista: { maxHeight: 243 },
  convite: { minHeight: ALVO_MINIMO, justifyContent: 'center' },
  lapis: {
    ...tipo.etiquetaManuscrita,
    fontFamily: tipo.marginalia.fontFamily,
    color: theme.sup.papel.tintaFraca,
  },
  deixar: {
    ...tipo.corpo,
    fontFamily: tipo.dadoTabular.fontFamily,
    color: theme.sup.papel.acento,
  },
}));
