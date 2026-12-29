import { ScrollView, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { tipo } from '../../tema/tipografia';
import { BwBotao } from '../BwBotao';
import { BwFolhaDoEstojo, type SuperficieDoEstojo } from './BwFolhaDoEstojo';
import { DesenhoDoGesto } from './desenhos';

const GESTOS = [
  [
    'Segure uma palavra.',
    'O estojo sobe. Ali você escolhe: grifar, anotar, dicionário ou traduzir.',
  ],
  [
    'Segure e arraste.',
    'O trecho cresce até onde você soltar. As alças das pontas ajustam depois.',
  ],
  ['Toque duas vezes.', 'No meio da página, abre direto o dicionário naquela palavra.'],
  ['Toque num grifo.', 'Para mudar a cor, anotar ou apagar.'],
] as const;

/** Os quatro gestos, uma vez só: na primeira vez que o estojo sobe. */
export function FolhaGuia({
  superficie,
  onEntendi,
}: {
  superficie: SuperficieDoEstojo;
  onEntendi: () => void;
}) {
  const { theme } = useUnistyles();
  return (
    <BwFolhaDoEstojo
      titulo="Como usar o estojo"
      superficie={superficie}
      onFechar={onEntendi}
      acoes={
        <BwBotao variante="primario" superficie={superficie} rotulo="Entendi" onPress={onEntendi} />
      }
    >
      <ScrollView style={estilos.rolagem}>
        {GESTOS.map(([gesto, texto], i) => (
          <View key={gesto} style={estilos.gesto(superficie)}>
            <DesenhoDoGesto qual={i as 0 | 1 | 2 | 3} cor={theme.sup[superficie].acento} />
            <Text style={estilos.texto(superficie)}>
              <Text style={tipo.realce}>{gesto}</Text> {texto}
            </Text>
          </View>
        ))}
      </ScrollView>
    </BwFolhaDoEstojo>
  );
}

const estilos = StyleSheet.create((theme) => ({
  rolagem: { maxHeight: 396 },
  gesto: (s: SuperficieDoEstojo) => ({
    flexDirection: 'row',
    gap: theme.esp[4],
    paddingVertical: theme.esp[3],
    borderTopWidth: 1,
    borderTopColor: theme.sup[s].borda,
  }),
  texto: (s: SuperficieDoEstojo) => ({ ...tipo.corpo, flex: 1, color: theme.sup[s].tinta }),
}));
