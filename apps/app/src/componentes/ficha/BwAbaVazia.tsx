import { Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { espelhar, giro } from '../../tema/geometria';
import type { NomeSuperficie } from '../../tema/superficies';
import { tipo } from '../../tema/tipografia';
import { BwIcone } from '../BwIcone';

const TEXTOS = {
  leituras: {
    kicker: 'Leituras',
    titulo: 'Nenhuma leitura ainda',
    texto:
      'Cada sessão de leitura deste livro fica anotada aqui, com o tempo, as páginas e o que você comentar ao encerrar.',
  },
  grifos: {
    kicker: 'Grifos',
    titulo: 'Nada grifado',
    texto:
      'No leitor, segure uma palavra e escolha um marca-texto. Os trechos marcados ficam guardados aqui.',
  },
} as const;

/** A aba que espera uma função que o leitor ainda não tem, e a de grifos sem nenhum. O vazio também é desenhado. */
export function BwAbaVazia({
  qual,
  superficie,
}: {
  qual: keyof typeof TEXTOS;
  superficie: NomeSuperficie;
}) {
  const { theme } = useUnistyles();
  const { kicker, titulo, texto } = TEXTOS[qual];
  return (
    <>
      <View style={estilos.cabeca(superficie)}>
        <Text style={estilos.kicker(superficie)}>{kicker}</Text>
        <Text accessibilityRole="header" style={estilos.titulo(superficie)}>
          {titulo}
        </Text>
      </View>
      {qual === 'leituras' ? (
        <View importantForAccessibility="no-hide-descendants" style={estilos.arte}>
          {[giro.fita, espelhar(giro.etiqueta)].map((rotacao, i) => (
            <View key={rotacao} style={estilos.linhaDoCartao(superficie)}>
              <View style={[estilos.carimbo(superficie), { transform: [{ rotate: rotacao }] }]}>
                {i === 0 && <BwIcone traco="broto" cor={theme.sup[superficie].acento} lado={27} />}
              </View>
              <View style={estilos.pautas}>
                <View style={estilos.pauta(superficie)} />
                <View style={[estilos.pauta(superficie), estilos.curta]} />
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View importantForAccessibility="no-hide-descendants" style={estilos.pagina}>
          <View style={estilos.pauta(superficie)} />
          <View>
            <View style={estilos.marca} />
            <View style={estilos.pauta(superficie)} />
            <View style={estilos.caneta}>
              <BwIcone traco="caneta" cor={theme.sup[superficie].tinta} lado={48} espessura={0.8} />
            </View>
          </View>
          <View style={[estilos.pauta(superficie), estilos.curta]} />
        </View>
      )}
      <Text style={estilos.recado(superficie)}>{texto}</Text>
    </>
  );
}

const estilos = StyleSheet.create((theme) => ({
  cabeca: (s: NomeSuperficie) => ({
    paddingBottom: theme.esp[4],
    borderBottomWidth: 2,
    borderBottomColor: theme.sup[s].acento,
  }),
  kicker: (s: NomeSuperficie) => ({ ...tipo.kicker, color: theme.sup[s].acento }),
  titulo: (s: NomeSuperficie) => ({ ...tipo.tituloCapitulo, color: theme.sup[s].tinta }),
  arte: { paddingTop: theme.esp[3], paddingBottom: theme.esp[5] },
  pagina: { gap: theme.esp[6], paddingVertical: theme.esp[7] },
  linhaDoCartao: (s: NomeSuperficie) => ({
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[5],
    paddingVertical: theme.esp[4],
    borderBottomWidth: 1,
    borderBottomColor: theme.sup[s].borda,
  }),
  carimbo: (s: NomeSuperficie) => ({
    width: 66,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: theme.sup[s].acento,
  }),
  pautas: { flex: 1, gap: theme.esp[5] },
  pauta: (s: NomeSuperficie) => ({ height: 1, backgroundColor: theme.sup[s].borda }),
  curta: { width: '62%' },
  marca: {
    position: 'absolute',
    left: 18,
    width: '52%',
    top: -9,
    height: 18,
    backgroundColor: theme.grifo.ambar,
  },
  caneta: { position: 'absolute', left: '56%', top: -42 },
  recado: (s: NomeSuperficie) => ({ ...tipo.microcopy, color: theme.sup[s].tintaFraca }),
}));
