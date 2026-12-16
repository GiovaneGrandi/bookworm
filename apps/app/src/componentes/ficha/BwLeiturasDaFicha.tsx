import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { useLeituras } from '../../dados/sessoes';
import { minutosLidos, quandoNaFicha, trechoLido } from '../../sessao';
import { giro } from '../../tema/geometria';
import type { NomeSuperficie } from '../../tema/superficies';
import { tipo } from '../../tema/tipografia';
import { BwAbaVazia } from './BwAbaVazia';

/**
 * A aba Leituras da ficha (RN-03.33c): cada sessão do livro, da mais nova à mais antiga, com o
 * dia, o tempo e o trecho lido, e o carimbo de como foi e o que ela escreveu, quando houver.
 */
export function BwLeiturasDaFicha({
  obraId,
  superficie,
}: {
  obraId: string;
  superficie: NomeSuperficie;
}) {
  const leituras = useLeituras(obraId);
  if (leituras.length === 0) return <BwAbaVazia qual="leituras" superficie={superficie} />;
  return (
    <>
      <Text accessibilityRole="header" style={estilos.titulo(superficie)}>
        {leituras.length === 1 ? 'Uma leitura' : `${leituras.length} leituras`}
      </Text>
      {leituras.map((l, i) => (
        <View key={l.id} style={estilos.registro(superficie)}>
          <View style={estilos.linha}>
            <View style={estilos.dados}>
              <Text style={estilos.quando(superficie)}>
                {quandoNaFicha(new Date(l.iniciadaEm))}
              </Text>
              <Text style={estilos.medida(superficie)}>
                {[minutosLidos(l.tempoAtivoMs), trechoLido(l.paginaInicio, l.paginaFim)]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
            {l.humor && (
              <Text
                style={[
                  estilos.carimbo(superficie),
                  { transform: [{ rotate: i % 2 ? giro.etiqueta : giro.fita }] },
                ]}
              >
                {l.humor}
              </Text>
            )}
          </View>
          {l.comentario && <Text style={estilos.comentario(superficie)}>{l.comentario}</Text>}
        </View>
      ))}
    </>
  );
}

const estilos = StyleSheet.create((theme) => ({
  titulo: (s: NomeSuperficie) => ({
    ...tipo.tituloCapitulo,
    paddingBottom: theme.esp[4],
    color: theme.sup[s].tinta,
  }),
  registro: (s: NomeSuperficie) => ({
    gap: theme.esp[2],
    paddingVertical: theme.esp[4],
    borderTopWidth: 1,
    borderTopColor: theme.sup[s].borda,
  }),
  linha: { flexDirection: 'row', alignItems: 'center', gap: theme.esp[4] },
  dados: { flex: 1 },
  quando: (s: NomeSuperficie) => ({ ...tipo.kicker, color: theme.sup[s].tintaFraca }),
  medida: (s: NomeSuperficie) => ({ ...tipo.corpo, color: theme.sup[s].tinta }),
  carimbo: (s: NomeSuperficie) => ({
    ...tipo.etiquetaManuscrita,
    paddingHorizontal: theme.esp[3],
    borderWidth: 2,
    borderRadius: 9999,
    borderColor: theme.sup[s].acento,
    color: theme.sup[s].acento,
  }),
  comentario: (s: NomeSuperficie) => ({ ...tipo.notaALapis, color: theme.sup[s].tinta }),
}));
