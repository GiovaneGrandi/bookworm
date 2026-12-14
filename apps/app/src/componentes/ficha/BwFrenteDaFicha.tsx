import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import type { MudancaNaFicha } from '../../dados/ficha';
import { corrigirObra } from '../../dados/obras';
import type { Ficha, Obra } from '../../dados/schema';
import { capaParaMostrar, marcaDaCapa } from '../../estante';
import { extensaoDaObra } from '../../ficha';
import { ALVO_MINIMO, giro } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { BwIcone } from '../BwIcone';
import { BwMiniaturaDeCapa } from '../estante/BwPrateleiras';
import { BwCampoALapis } from './BwCampoALapis';
import { BwLinhaDaFicha } from './BwLinhaDaFicha';
import { BwVerTambem } from './BwVerTambem';

type CampoDaFicha = 'genero' | 'resumo' | 'ano' | 'edicao' | 'daria';

const CAMPOS: { campo: CampoDaFicha; rotulo: string; convite: string }[] = [
  { campo: 'genero', rotulo: 'Gênero', convite: 'romance, conto, poesia…' },
  { campo: 'resumo', rotulo: 'Em uma linha', convite: 'o livro, nas suas palavras' },
  { campo: 'ano', rotulo: 'Obra de', convite: 'de que ano é a história?' },
  { campo: 'edicao', rotulo: 'Edição', convite: 'editora, ano, quem deu' },
];
const DEPOIS_DE_LIDO = {
  campo: 'daria',
  rotulo: 'Eu daria a',
  convite: 'quem vem à cabeça?',
} as const;

/** A frente da ficha: a capa presa por um clipe, o que se sabe do livro e o que ela anota. */
export function BwFrenteDaFicha({
  obra,
  ficha,
  onMudar,
  onAbrirFicha,
  onAviso,
}: {
  obra: Obra;
  ficha: Ficha;
  onMudar: (mudanca: MudancaNaFicha) => void;
  onAbrirFicha: (id: string) => void;
  onAviso: (texto: string, desfazer: () => void) => void;
}) {
  const { theme } = useUnistyles();
  const [corrigindo, setCorrigindo] = useState(false);
  const titulo = obra.titulo.replace(/\s+/g, ' ').trim();
  const campos = obra.estado === 'concluido' ? [...CAMPOS, DEPOIS_DE_LIDO] : CAMPOS;

  function anotar(campo: CampoDaFicha, texto: string) {
    const antes = ficha[campo];
    onMudar({ [campo]: texto || null });
    if (antes && !texto) onAviso('Anotação apagada.', () => onMudar({ [campo]: antes }));
  }

  return (
    <>
      <View style={estilos.cabeca}>
        <View style={estilos.capa}>
          <BwMiniaturaDeCapa obra={obra} imagem={capaParaMostrar(obra)} />
          <View style={estilos.clipe}>
            <BwIcone traco="clipe" cor={theme.arte.ficha.clipe} lado={42} espessura={1.1} />
          </View>
        </View>
        <View style={estilos.nome}>
          <Text style={estilos.estado}>{marcaDaCapa(obra)}</Text>
          <Text accessibilityRole="header" style={estilos.titulo}>
            {titulo}
          </Text>
          {obra.autor && <Text style={estilos.autor}>{obra.autor}</Text>}
          <Pressable
            onPress={() => setCorrigindo(!corrigindo)}
            accessibilityRole="button"
            style={estilos.corrigir}
          >
            <Text style={estilos.corrigirTexto}>
              {corrigindo ? 'pronto' : 'corrigir título ou autoria'}
            </Text>
          </Pressable>
        </View>
      </View>

      {corrigindo && (
        <>
          <BwCampoALapis
            rotulo="Título"
            valor={titulo}
            convite="dar um nome a ele"
            maximo={200}
            onGuardar={(t) => corrigirObra(obra.id, 'titulo', t)}
          />
          <BwCampoALapis
            rotulo="Autoria"
            valor={obra.autor}
            convite="quem escreveu, se souber"
            maximo={200}
            onGuardar={(t) => corrigirObra(obra.id, 'autor', t)}
          />
        </>
      )}
      {campos.map(({ campo, rotulo, convite }) => (
        <BwCampoALapis
          key={campo}
          rotulo={rotulo}
          valor={ficha[campo]}
          convite={convite}
          onGuardar={(t) => anotar(campo, t)}
        />
      ))}
      <BwLinhaDaFicha rotulo="Extensão">
        <Text style={estilos.dado}>{extensaoDaObra(obra)}</Text>
      </BwLinhaDaFicha>
      <BwVerTambem obra={obra} onAbrir={onAbrirFicha} onAviso={onAviso} />
    </>
  );
}

const estilos = StyleSheet.create((theme) => ({
  cabeca: {
    flexDirection: 'row',
    gap: theme.esp[5],
    paddingBottom: theme.esp[4],
    borderBottomWidth: 2,
    borderBottomColor: theme.sup.papel.acento,
  },
  capa: {
    width: 84,
    alignSelf: 'flex-start',
    transform: [{ rotate: giro.etiqueta }],
  },
  clipe: { position: 'absolute', top: -18, right: -3 },
  nome: { flex: 1, minWidth: 0 },
  estado: {
    ...tipo.kicker,
    color: theme.sup.papel.acento,
  },
  titulo: {
    ...tipo.tituloCapitulo,
    marginTop: theme.esp[1],
    color: theme.sup.papel.tinta,
  },
  autor: {
    ...tipo.corpo,
    color: theme.sup.papel.tinta,
  },
  corrigir: {
    minHeight: ALVO_MINIMO,
    justifyContent: 'center',
  },
  corrigirTexto: {
    ...tipo.marginalia,
    textDecorationLine: 'underline',
    color: theme.sup.papel.acento,
  },
  dado: {
    ...tipo.corpo,
    paddingVertical: theme.esp[4],
    color: theme.sup.papel.tinta,
  },
}));
